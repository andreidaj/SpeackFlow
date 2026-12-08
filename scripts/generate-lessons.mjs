// Pasul 4: scrie cu Claude lecțiile care lipsesc din catalog (42 la început).
// Fiecare lecție e verificată automat (formă, număr de exerciții), apoi:
//  - salvată în continut/lectii-generate/<id>.json (pentru istoric și corecturi pe GitHub);
//  - salvată în continut/de-verificat/<id>.md, ușor de citit de cine verifică engleza;
//  - salvată în baza de date cu statusul „needs_review” (nu apare încă în aplicație).
// După verificare: npm run publish -- <id> (sau --toate).
//
//   npm run lessons                     toate lecțiile lipsă
//   npm run lessons -- --nivel B2       doar un nivel
//   npm run lessons -- a1-3 a1-4        doar lecțiile date
//   npm run lessons -- --fara-db        doar fișierele, fără baza de date
//   npm run lessons -- --suprascrie     rescrie și lecțiile deja generate
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import Anthropic from '@anthropic-ai/sdk'
import { ROOT, db, readJSON } from './lib.mjs'

// Sonnet: lecții bune la un preț mic. Se poate schimba cu ANTHROPIC_MODEL în scripts/.env.
const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5'
const args = process.argv.slice(2)
const flag = (f) => args.includes(f)
const lvArg = args[args.indexOf('--nivel') + 1]
const only = args.filter((a) => /^[ab]\d-\d+$/.test(a))
const noDb = flag('--fara-db')

const clean = (s) =>
  String(s ?? '')
    .replace(/[<>`]/g, '')
    .replace(/"/g, '”')
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim()
const norm = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.,!?;:'’"”„]/g, '').replace(/\s+/g, ' ').trim()

const LEVEL_STYLE = {
  A1: 'very simple, present tense, everyday words',
  A2: 'simple sentences, common words',
  B1: 'clear everyday and work language, some opinions',
  B2: 'rich vocabulary, nuanced and professional language',
}

// Același text ca lessonPrompt() din prototip, cu forma răspunsului dată de schema de mai jos.
const prompt = (t) => `You write one English lesson for Romanian-speaking teenagers and young adults at CEFR level ${t.nivel}.
Topic (Romanian): "${t.titlu}". Grammar focus: "${t.gramatica}".
Fill in:
- words: exactly 8 pairs [english word or short phrase, traducere în română]: new, useful vocabulary for the topic.
- sent: exactly 4 pairs [Propoziție în română., English translation]. The English has no punctuation at all (no commas, no full stop), 4 to ${t.nivel === 'A1' || t.nivel === 'A2' ? 9 : 13} words, and the Romanian sentence means exactly the same.
- gram.name: name of the grammar point, in Romanian. gram.rule: 2-3 short sentences in Romanian explaining the rule, with English examples; put key forms in **double asterisks**.
- gram.q: exactly 4 exercises: an English sentence with ___ for the gap, the answer, 3 wrong options, a one-sentence explanation in Romanian of why the answer is right, and the Romanian translation of the full sentence with the gap filled in (ro). Every sentence practises the grammar focus.
- listen: exactly 4 items: a question in English, a natural correct answer, 2 plausible but wrong answers, a one-sentence explanation in Romanian of why the answer fits the question.
- conv: exactly 4 turns of the chatbot Max: a short friendly reaction plus ONE question about the topic, a hint in Romanian on how to answer with an English starter phrase, 3 to 6 lowercase English keywords a good answer will likely contain, and a model answer in English.
Everything must fit level ${t.nivel} (${LEVEL_STYLE[t.nivel]}). Wrong options are plausible but clearly wrong for a teacher. Romanian uses correct diacritics (ă, â, î, ș, ț). No quotation marks inside strings.`

const S = { type: 'string' }
const arr = (items) => ({ type: 'array', items })
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
const SCHEMA = obj({
  words: arr(arr(S)),
  sent: arr(arr(S)),
  gram: obj({ name: S, rule: S, q: arr(obj({ sentence: S, answer: S, wrong: arr(S), why: S, ro: S })) }),
  listen: arr(obj({ question: S, answer: S, wrong: arr(S), why: S })),
  conv: arr(obj({ max: S, hint: S, keywords: arr(S), model: S })),
})

/** Verifică și curăță lecția (ca cleanLesson() din prototip). Întoarce null dacă nu e bună. */
function cleanLesson(r, t) {
  const words = (r.words || [])
    .filter((w) => Array.isArray(w) && w[0] && w[1])
    .map((w) => [clean(w[0]), clean(w[1])])
    .filter((w, i, a) => a.findIndex((x) => x[0].toLowerCase() === w[0].toLowerCase()) === i)
    .slice(0, 8)
  const sent = (r.sent || [])
    .filter((s) => Array.isArray(s) && s[0] && s[1])
    .map((s) => [clean(s[0]), String(s[1]).replace(/[^A-Za-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim()])
    .filter((s) => s[1].split(' ').length >= 3)
    .slice(0, 4)
  const g = r.gram || {}
  const q = (g.q || [])
    .filter((x) => String(x.sentence).includes('___') && x.answer)
    .map((x) => {
      const a = clean(x.answer)
      const o = [...new Set([a, ...(x.wrong || []).map(clean)].filter(Boolean))].slice(0, 4)
      return [clean(x.sentence).replace(/_{3,}/, '___'), a, o, clean(x.why), clean(x.ro)]
    })
    .filter((x) => x[2].length >= 2)
    .slice(0, 4)
  const listen = (r.listen || [])
    .filter((x) => x.question && x.answer)
    .map((x) => [clean(x.question), clean(x.answer), (x.wrong || []).map(clean).filter((w) => w && w !== clean(x.answer)).slice(0, 3), clean(x.why)])
    .filter((x) => x[2].length)
    .slice(0, 4)
  const conv = (r.conv || [])
    .filter((x) => x.max)
    .map((x) => {
      const m = clean(x.model)
      let kw = (x.keywords || []).map((k) => norm(clean(k))).filter(Boolean)
      if (!kw.length) kw = norm(m).split(' ').filter((w) => w.length > 3).slice(0, 4)
      return [clean(x.max), clean(x.hint), kw, m]
    })
    .slice(0, 4)
  if (words.length < 6 || sent.length < 3 || q.length < 3 || listen.length < 3 || conv.length < 3) return null
  const rule = clean(g.rule).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  return { id: t.id, lv: t.nivel, title: t.titlu, words, sent, gram: { name: clean(g.name) || t.gramatica, rule, q }, listen, conv }
}

/** Lecția, într-o formă ușor de citit pentru cine o verifică. */
function reviewMd(l, t) {
  const rows = (a, f) => a.map(f).join('\n')
  return `# ${l.id} · ${l.title} (${l.lv})

Gramatică: **${t.gramatica}**. Verifică engleza, traducerile și explicațiile. Corecturile se fac în \`continut/lectii-generate/${l.id}.json\`.

## Cuvinte
${rows(l.words, (w) => `- **${w[0]}** = ${w[1]}`)}

## Propoziții (română → engleză, fără punctuație)
${rows(l.sent, (s) => `- ${s[0]} → *${s[1]}*`)}

## Regula: ${l.gram.name}
${l.gram.rule.replace(/<\/?b>/g, '**')}

${rows(l.gram.q, (q) => `- ${q[0]} → **${q[1]}** (variante: ${q[2].join(' / ')})\n  - De ce: ${q[3]}\n  - Traducere: ${q[4] || '—'}`)}

## Audio
${rows(l.listen, (q) => `- ${q[0]} → **${q[1]}** (greșite: ${q[2].join(' / ')})\n  - De ce: ${q[3]}`)}

## Conversația cu Max
${rows(l.conv, (c) => `- Max: ${c[0]}\n  - Indiciu: ${c[1]}\n  - Cuvinte-cheie: ${c[2].join(', ')}\n  - Model: ${c[3]}`)}
`
}

const client = new Anthropic()
async function write(t) {
  for (let k = 0; k < 3; k++) {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      messages: [{ role: 'user', content: prompt(t) }],
      output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
    })
    const msg = await stream.finalMessage()
    if (msg.stop_reason !== 'end_turn') {
      console.warn(`  ${t.id}: răspuns oprit (${msg.stop_reason}), încerc din nou`)
      continue
    }
    try {
      const text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
      const l = cleanLesson(JSON.parse(text), t)
      if (l) return l
    } catch {
      /* JSON stricat: încercăm din nou */
    }
    console.warn(`  ${t.id}: lecția nu a trecut verificarea, încerc din nou`)
  }
  return null
}

const catalog = readJSON('catalog-lectii')
const genDir = new URL('continut/lectii-generate/', ROOT),
  revDir = new URL('continut/de-verificat/', ROOT)
mkdirSync(genDir, { recursive: true })
mkdirSync(revDir, { recursive: true })

const sb = noDb ? null : db()
const inDb = new Set()
if (sb) {
  const { data, error } = await sb.from('lessons').select('id')
  if (error) throw error
  data.forEach((r) => inDb.add(r.id))
}

const todo = catalog.filter(
  (t) =>
    !t.scrisa &&
    (!only.length || only.includes(t.id)) &&
    (!lvArg || lvArg.startsWith('--') || t.nivel === lvArg) &&
    (flag('--suprascrie') || only.length || !(inDb.has(t.id) || existsSync(new URL(`${t.id}.json`, genDir)))),
)
console.log(`De scris: ${todo.length} lecții (model ${MODEL}).`)

let ok = 0
const failed = []
for (const t of todo) {
  process.stdout.write(`- ${t.id} · ${t.titlu}… `)
  const l = await write(t)
  if (!l) {
    failed.push(t.id)
    console.log('nu a reușit')
    continue
  }
  writeFileSync(new URL(`${t.id}.json`, genDir), JSON.stringify(l, null, 2) + '\n')
  writeFileSync(new URL(`${t.id}.md`, revDir), reviewMd(l, t))
  if (sb) {
    const { error } = await sb
      .from('lessons')
      .upsert({ id: l.id, level: l.lv, title: l.title, grammar: t.gramatica, lesson: l, status: 'needs_review', source: 'claude', updated_at: new Date().toISOString() })
    if (error) throw error
  }
  ok++
  console.log('gata')
}
console.log(`\nScrise: ${ok}. ${failed.length ? 'Nereușite (rulează din nou): ' + failed.join(', ') : ''}`)
console.log('Urmează: verificarea în continut/de-verificat/, apoi „npm run publish -- <id>”.')
