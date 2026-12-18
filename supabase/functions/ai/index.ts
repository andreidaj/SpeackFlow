// Serverul pentru Claude: corectări, analiza vorbitului, scenarii și articole.
// Cheia API stă doar aici (secretul ANTHROPIC_API_KEY), iar fiecare utilizator are o limită de cereri pe zi.
import Anthropic from 'npm:@anthropic-ai/sdk'
import { admin, cors, json, userOf } from '../_shared/http.ts'
import { mock } from './mock.ts'
import { cleanLesson, LESSON_SCHEMA, lessonPrompt } from './lesson.ts'
import { articlePrompt, evalPrompt, type Level, SCHEMAS, scenarioSystem, scoreInstruction, speechPrompt, talkScoreInstruction, talkSystem } from './prompts.ts'

// Haiku: rapid și ieftin, potrivit pentru corectări, Max, scenarii și articole. Se poate schimba cu ANTHROPIC_MODEL.
const MODEL = Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-haiku-5-5'
// Haiku nu are „fallback” pe server; celelalte modele îl folosesc.
const FALLBACK = !MODEL.includes('haiku')
// Folosiri pe zi: o conversație, un scenariu, un articol sau o analiză de 60 s = 1 folosire.
const LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') ?? '10')
// Replici în conversații, note finale și corectări din lecții: nu consumă folosiri, dar au o plasă de siguranță.
// Conversații față în față pe zi (intră și în cele LIMIT folosiri).
const TALK_LIMIT = Number(Deno.env.get('AI_TALK_LIMIT') ?? '2')
// Lecții noi create pe zi pentru un cont (nu intră în cele LIMIT folosiri: sunt partea de bază a învățatului).
const LESSON_LIMIT = Number(Deno.env.get('AI_LESSON_LIMIT') ?? '2')
const TURN_LIMIT = Number(Deno.env.get('AI_TURN_LIMIT') ?? '150')
const LEVELS = ['A1', 'A2', 'B1', 'B2']
// Subiectele de articole pe interese. Aceeași listă e și în app/src/pages/Articles.tsx: schimbă-le împreună.
const ART_BY: Record<string, string[]> = {
  'IT și programare': ['Inteligență artificială', 'Securitate online', 'Programare', 'Telefoane și gadgeturi', 'Internet și rețele sociale', 'Cloud și date', 'Roboți', 'Cariere în IT'],
  'Jocuri video': ['Jocuri video', 'Cum se face un joc', 'eSport și turnee'],
  Sport: ['Fotbal', 'Alergare și sănătate', 'Jocurile Olimpice'],
  Muzică: ['Instrumente muzicale', 'Cum se face o melodie', 'Festivaluri de muzică'],
  'Filme și seriale': ['Cum se face un film', 'Seriale și streaming', 'Efecte speciale'],
  Călătorii: ['Călătorii cu buget mic', 'Orașe din Europa', 'Obiceiuri din alte țări'],
  Mâncare: ['Mâncăruri din alte țări', 'Gătit sănătos', 'Cafea și ceai'],
  Modă: ['Istoria modei', 'Modă sustenabilă', 'Stil personal'],
  Știință: ['Spațiul și planetele', 'Corpul uman', 'Clima și natura'],
  'Afaceri și bani': ['Cum economisești bani', 'Cum pornești o afacere', 'Interviul de angajare'],
}
const ART_T = Object.values(ART_BY).flat()
const areaOf = (t: string) => Object.keys(ART_BY).find((k) => ART_BY[k].includes(t)) ?? 'IT și programare'
const MOCK = Deno.env.get('AI_MOCK') === '1'
const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') ?? 'mock' })

class Fail {
  constructor(
    public code: string,
    public status = 400,
  ) {}
}

/** Curăță textul de la Claude înainte să ajungă în aplicație. */
const clean = (s: unknown, max = 2000) =>
  String(s ?? '')
    .replace(/[<>`]/g, '')
    .replace(/"/g, '”')
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
const txt = (s: unknown, max: number) => {
  const v = String(s ?? '').trim()
  if (!v || v.length > max) throw new Fail('bad_input')
  return v
}
const level = (v: unknown): Level => {
  if (!LEVELS.includes(String(v))) throw new Fail('bad_input')
  return v as Level
}
/** Numele ales de utilizator pentru asistent: doar litere, spații și cratimă, cel mult 24 de caractere. */
const botName = (v: unknown) => (typeof v === 'string' ? v.replace(/[^\p{L} -]/gu, '').trim().slice(0, 24) : '') || 'Max'
const score10 = (v: unknown) => Math.max(0, Math.min(10, Math.round(Number(v) || 0)))
const bare = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim()
/** Ce se schimbă de fapt într-o corectură, fără cuvintele comune din jur: „warm and suny” → „warm and sunny” înseamnă „suny” → „sunny”. */
const coreOf = (wrong: string, right: string) => {
  const w = bare(wrong).split(' '),
    r = bare(right).split(' ')
  let before = '',
    after = ''
  while (w.length && r.length && w[0] === r[0]) {
    before = w.shift()!
    r.shift()
  }
  while (w.length && r.length && w[w.length - 1] === r[r.length - 1]) {
    after = w.pop()!
    r.pop()
  }
  const k = `${w.join(' ')}>${r.join(' ')}`
  // cuvânt lipsă sau în plus: contează și locul (două „the” lipsă în locuri diferite sunt două greșeli)
  return w.length && r.length ? k : `${before}|${k}|${after}`
}
// deno-lint-ignore no-explicit-any
const cleanFixes = (f: any, n: number) =>
  (Array.isArray(f) ? f : [])
    .map((x) => ({ wrong: clean(x?.wrong, 300), right: clean(x?.right, 300), why: clean(x?.why, 500) }))
    .filter((x) => x.wrong && x.right)
    // majusculele și punctuația nu sunt greșeli (răspunsurile vin adesea din recunoașterea vocii)
    .filter((x) => bare(x.wrong) !== bare(x.right))
    // aceeași greșeală apare o singură dată
    .filter((x, i, all) => all.findIndex((y) => coreOf(y.wrong, y.right) === coreOf(x.wrong, x.right)) === i)
    .slice(0, n)

type Msg = { role: 'user' | 'assistant'; content: string }

/** O cerere către Claude, cu răspuns JSON după schema dată. */
// deno-lint-ignore no-explicit-any
async function ask(schema: Record<string, unknown>, messages: Msg[], opts: { system?: string; effort: 'low' | 'medium'; maxTokens?: number }): Promise<any> {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: opts.maxTokens ?? 8000,
    ...(opts.system ? { system: opts.system } : {}),
    messages,
    output_config: { effort: opts.effort, format: { type: 'json_schema', schema } },
    // Dacă modelul refuză din motive de siguranță, Anthropic reîncearcă singur pe alt model (nu și la Haiku).
    ...(FALLBACK ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
  })
  // deno-lint-ignore no-explicit-any
  const r = res as any
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Fail('bad_json', 502)
  const text = (r.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('')
  try {
    return JSON.parse(text)
  } catch {
    throw new Fail('bad_json', 502)
  }
}

// deno-lint-ignore no-explicit-any
async function scenario(id: unknown): Promise<{ role: string; desc: string; goals: string[] }> {
  const { data } = await admin().from('content').select('data').eq('key', 'scenarii').maybeSingle()
  // deno-lint-ignore no-explicit-any
  const s = ((data?.data ?? []) as any[]).find((x) => x.id === id)
  if (!s) throw new Fail('bad_input')
  return { role: s.rol, desc: s.descriere, goals: s.obiective }
}

/** Istoricul conversației trimis de aplicație: replici alternate, scurte, cel mult 6 ture. */
function history(h: unknown): Msg[] {
  if (!Array.isArray(h) || h.length > 13) throw new Fail('bad_input')
  return h.map((m, i) => {
    const role = i % 2 === 0 ? 'assistant' : 'user'
    if (m?.role !== role) throw new Fail('bad_input')
    return { role, content: txt(m.content, 800) }
  })
}

// deno-lint-ignore no-explicit-any
async function handle(action: string, b: any) {
  switch (action) {
    case 'eval': {
      const lv = level(b.lv)
      const j = await ask(SCHEMAS.eval, [{ role: 'user', content: evalPrompt(lv, txt(b.question, 500), txt(b.answer, 1500), clean(b.extra, 500)) }], { effort: 'low' })
      const fixes = cleanFixes(j.fixes, 4)
      // plasă de siguranță: un răspuns care se înțelege și răspunde la întrebare nu primește niciodată „Rău”,
      // iar fără greșeli adevărate primește cel puțin 8
      const floor = j.answered === true ? (fixes.length ? 6 : 8) : 0
      return { score: Math.max(floor, score10(j.score)), good: clean(j.good), better: clean(j.better), tip: clean(j.tip, 400), fixes }
    }
    case 'speech': {
      const lv = level(b.lv)
      const secs = Math.max(1, Math.min(120, Number(b.secs) || 60))
      const j = await ask(SCHEMAS.speech, [{ role: 'user', content: speechPrompt(lv, txt(b.topic, 300), txt(b.text, 3000), secs) }], { effort: 'medium' })
      return {
        score: score10(j.score),
        summary: clean(j.summary),
        fixes: cleanFixes(j.fixes, 4),
        links: (j.links ?? []).slice(0, 3).map((x: unknown) => clean(x, 80)).filter(Boolean),
        // deno-lint-ignore no-explicit-any
        phrases: (j.phrases ?? []).filter((p: any) => Array.isArray(p) && p[0] && p[1]).slice(0, 3).map((p: unknown[]) => [clean(p[0], 200), clean(p[1], 200)]),
        better: clean(j.better),
      }
    }
    case 'scenario': {
      const lv = level(b.lv),
        sc = await scenario(b.id),
        h = history(b.history)
      if (h.length && h[h.length - 1].role !== 'user') throw new Fail('bad_input')
      const j = await ask(SCHEMAS.turn, [{ role: 'user', content: 'Start the scenario now.' }, ...h], { system: scenarioSystem(lv, sc.role, sc.desc, sc.goals), effort: 'low' })
      return { reply: clean(j.reply, 800), fixes: h.length ? cleanFixes(j.fixes, 3) : [], tip: clean(j.tip, 400) }
    }
    case 'scenario-score': {
      const lv = level(b.lv),
        sc = await scenario(b.id),
        h = history(b.history)
      if (!h.length || h[h.length - 1].role !== 'user') throw new Fail('bad_input')
      h[h.length - 1] = { role: 'user', content: h[h.length - 1].content + scoreInstruction(sc.goals) }
      const j = await ask(SCHEMAS.score, [{ role: 'user', content: 'Start the scenario now.' }, ...h], { system: scenarioSystem(lv, sc.role, sc.desc, sc.goals), effort: 'medium' })
      return {
        score: score10(j.score),
        summary: clean(j.summary),
        done: sc.goals.map((_, i) => !!(j.done ?? [])[i]),
        improve: (j.improve ?? []).slice(0, 3).map((x: unknown) => clean(x, 300)).filter(Boolean),
      }
    }
    case 'talk': {
      const lv = level(b.lv),
        h = history(b.history),
        topic = txt(b.topic, 300)
      if (h.length && h[h.length - 1].role !== 'user') throw new Fail('bad_input')
      const j = await ask(SCHEMAS.turn, [{ role: 'user', content: 'Start the conversation now.' }, ...h], { system: talkSystem(lv, topic, botName(b.name)), effort: 'low' })
      return { reply: clean(j.reply, 800), fixes: h.length ? cleanFixes(j.fixes, 3) : [], tip: '' }
    }
    case 'talk-score': {
      const lv = level(b.lv),
        h = history(b.history),
        topic = txt(b.topic, 300)
      if (!h.length || h[h.length - 1].role !== 'user') throw new Fail('bad_input')
      h[h.length - 1] = { role: 'user', content: h[h.length - 1].content + talkScoreInstruction }
      const j = await ask(SCHEMAS.speech, [{ role: 'user', content: 'Start the conversation now.' }, ...h], { system: talkSystem(lv, topic, botName(b.name)), effort: 'medium' })
      return {
        score: score10(j.score),
        summary: clean(j.summary),
        fixes: cleanFixes(j.fixes, 4),
        links: (j.links ?? []).slice(0, 3).map((x: unknown) => clean(x, 80)).filter(Boolean),
        // deno-lint-ignore no-explicit-any
        phrases: (j.phrases ?? []).filter((p: any) => Array.isArray(p) && p[0] && p[1]).slice(0, 3).map((p: unknown[]) => [clean(p[0], 200), clean(p[1], 200)]),
        better: clean(j.better),
      }
    }
    case 'lesson': {
      const ctx = {
        id: /^[ab]\d-\d+$/.test(String(b.id)) ? String(b.id) : (() => {
          throw new Fail('bad_input')
        })(),
        lv: level(b.lv),
        title: txt(b.title, 120),
        grammar: txt(b.grammar, 160),
        interests: (Array.isArray(b.interests) ? b.interests : []).slice(0, 10).map((x: unknown) => clean(x, 40)).filter(Boolean),
        mistakes: (Array.isArray(b.mistakes) ? b.mistakes : [])
          .slice(0, 8)
          // deno-lint-ignore no-explicit-any
          .map((m: any) => [clean(m?.[0], 160), clean(m?.[1], 160)])
          .filter((m: string[]) => m[0] && m[1]) as [string, string][],
        name: botName(b.name),
      }
      for (let k = 0; k < 2; k++) {
        const l = cleanLesson(await ask(LESSON_SCHEMA, [{ role: 'user', content: lessonPrompt(ctx) }], { effort: 'medium', maxTokens: 12000 }), ctx)
        if (l) return l
      }
      throw new Fail('bad_json', 502)
    }
    case 'article': {
      const lv = level(b.lv)
      const topic = ART_T.includes(b.topic) ? b.topic : ART_T[0]
      const j = await ask(SCHEMAS.article, [{ role: 'user', content: articlePrompt(lv, topic, areaOf(topic)) }], { effort: 'medium', maxTokens: 12000 })
      const p = (j.paragraphs ?? []).map((x: unknown) => clean(x, 3000)).filter(Boolean)
      // deno-lint-ignore no-explicit-any
      const gl = (j.glossary ?? []).filter((g: any) => Array.isArray(g) && g[0] && g[1]).slice(0, 8).map((g: unknown[]) => [clean(g[0], 80), clean(g[1], 120)])
      const qs = (j.questions ?? [])
        // deno-lint-ignore no-explicit-any
        .map((q: any) => {
          const a = clean(q?.answer, 300)
          return [clean(q?.question, 300), a, (q?.wrong ?? []).map((x: unknown) => clean(x, 300)).filter((x: string) => x && x !== a).slice(0, 3), clean(q?.why, 500)]
        })
        .filter((q: unknown[]) => q[0] && q[1] && (q[2] as string[]).length >= 2)
        .slice(0, 5)
      if (p.length < 2 || qs.length < 3) throw new Fail('bad_json', 502)
      return { id: 'art-' + Date.now(), lv, topic, title: clean(j.title, 200) || topic, intro: clean(j.intro_ro, 400), p, gl, qs, open: clean(j.open, 400) || 'What do you think about this topic? Why?' }
    }
  }
  throw new Fail('bad_input')
}

/** Ziua de azi la București (aceeași cu cea folosită de ai_take în baza de date). */
const bucharestDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest' }).format(new Date())

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ code: 'bad_input' }, 405)
  const user = await userOf(req)
  if (!user) return json({ code: 'auth' }, 401)
  let body
  try {
    body = await req.json()
  } catch {
    return json({ code: 'bad_input' }, 400)
  }
  const action = String(body?.action)
  if (action === 'quota') {
    const { data } = await admin().from('ai_usage').select('count, talks, lessons').eq('user_id', user.id).eq('day', bucharestDay()).maybeSingle()
    const left = Math.max(0, LIMIT - (data?.count ?? 0))
    return json({ limit: LIMIT, left, talkLimit: TALK_LIMIT, talksLeft: Math.min(left, Math.max(0, TALK_LIMIT - (data?.talks ?? 0))), lessonLimit: LESSON_LIMIT, lessonsLeft: Math.max(0, LESSON_LIMIT - (data?.lessons ?? 0)) })
  }
  // Limita zilnică: începutul unei activități consumă o folosire, replicile de după nu.
  const fresh = !(Array.isArray(body?.history) && body.history.length)
  if (action === 'lesson') {
    const { data: ok, error } = await admin().rpc('ai_take_lesson', { p_user: user.id, p_limit: LESSON_LIMIT })
    if (error) return json({ code: 'error' }, 500)
    if (!ok) return json({ code: 'lesson_limit' }, 429)
  } else if (action === 'talk' && fresh) {
    const { data: r, error } = await admin().rpc('ai_take_talk', { p_user: user.id, p_limit: LIMIT, p_talk_limit: TALK_LIMIT })
    if (error) return json({ code: 'error' }, 500)
    if (r !== 'ok') return json({ code: r === 'talk' ? 'talk_limit' : 'daily_limit' }, 429)
  } else {
    const starts = action === 'speech' || action === 'article' || (action === 'scenario' && fresh)
    const { data: allowed, error } = await admin().rpc(starts ? 'ai_take' : 'ai_take_turn', { p_user: user.id, p_limit: starts ? LIMIT : TURN_LIMIT })
    if (error) return json({ code: 'error' }, 500)
    if (!allowed) return json({ code: 'daily_limit' }, 429)
  }
  try {
    if (MOCK) {
      const m = mock(action, body)
      return m ? json(m) : json({ code: 'bad_input' }, 400)
    }
    return json(await handle(action, body))
  } catch (e) {
    if (e instanceof Fail) return json({ code: e.code }, e.status)
    if (e instanceof Anthropic.RateLimitError) return json({ code: 'rate_limited' }, 429)
    console.error(e)
    return json({ code: 'error' }, 500)
  }
})
