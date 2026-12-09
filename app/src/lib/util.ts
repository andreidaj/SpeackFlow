import { t } from './i18n'
/** Curăță textul primit de la Claude: fără caractere care ar putea strica pagina. */
export const clean = (s: unknown) =>
  String(s ?? '')
    .replace(/[<>`]/g, '')
    .replace(/"/g, '”')
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim()

export function shuffle<T>(a: readonly T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

export const pick = <T,>(a: readonly T[]): T => a[(Math.random() * a.length) | 0]

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[.,!?;:'’"”„]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export const dkey = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
export const today = () => dkey(new Date())
export const dshort = (k: string) => k.slice(8) + '.' + k.slice(5, 7)
export const addDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return dkey(d)
}
export function weekKey(d = new Date()) {
  const m = new Date(d)
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7))
  return dkey(m)
}

export type Pair = [number, number]
export const pct = ([a, b]: Pair) => (b ? Math.round((a / b) * 100) : 0)
export const tot = (sc: Record<string, Pair> | undefined): Pair =>
  Object.values(sc || {}).reduce<Pair>((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0])

export function lev(a: string, b: string) {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

export function parseJSON<T = unknown>(t: string): T {
  const a = t.indexOf('{'),
    b = t.lastIndexOf('}')
  if (a < 0 || b < a) throw { code: 'bad_json' }
  return JSON.parse(t.slice(a, b + 1)) as T
}

/** Scoate tot HTML-ul, în afară de <b>, <i>, <mark>, <br>, folosite în regulile de gramatică. */
export function safeRich(html: string) {
  return String(html)
    .replace(/<(?!\/?(b|i|mark|br)\s*\/?>)[^>]*>/gi, '')
    .replace(/javascript:/gi, '')
}

export const LINK = ['because', 'however', 'although', 'therefore', 'so', 'but', 'first', 'then', 'also', 'in my view', 'i think']
export const LINK2 = ['because', 'however', 'although', 'therefore', 'so', 'but', 'and', 'then', 'also', 'when', 'if', 'which', 'that', 'since', 'while', 'whereas', 'despite', 'unless']

const RULES: [RegExp, string][] = [
  [/\bi am agree\b/, '„I am agree” → „I agree”. În engleză „agree” e verb, deci nu are nevoie de „am”.'],
  [/\bi have (\d+|eighteen|nineteen|twenty\w*) years\b/, 'Vârsta se spune cu „to be”: „I am 20 years old”, nu „I have 20 years”.'],
  [/\b(he|she|it) (have|do|go|like|want|eat|drink|work|live)\b/, 'După he / she / it verbul la prezent primește -s: has, does, goes, likes, wants…'],
  [/\b(he|she|it) don'?t\b/, 'Cu he / she / it se folosește „doesn\'t”, nu „don\'t”.'],
  [/\bmore (better|bigger|easier|worse)\b/, '„Better” e deja comparativ, așa că nu mai pui „more” în fața lui.'],
  [/\bpeople is\b/, '„People” e plural în engleză → „people are”.'],
  [/\bin (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/, 'Cu zilele săptămânii se folosește „on”: „on Monday”.'],
  [/\bi am (go|work|study|learn|play|read)\b/, 'După „I am” verbul are nevoie de -ing (I am working) sau renunți la „am” (I work).'],
  [/\byesterday i (go|eat|see|buy|have|do)\b/, '„Yesterday” cere trecutul: went, ate, saw, bought, had, did.'],
  [/\bi (want|like) go\b/, 'Între „want / like” și alt verb pui „to”: „I want to go”.'],
  [/\bvery (amazing|awesome|fantastic|wonderful|perfect|excellent|terrible|awful|huge|delicious)\b/, '„Amazing”, „perfect”, „terrible” sunt deja cuvinte foarte puternice și nu merg cu „very”. Spune „really amazing” sau doar „amazing”.'],
  [/(^|[,.;!?]\s*)(is|was|has|have) (a|an|the|very|so|really|\d+)\b/, 'Lipsește subiectul. În engleză propoziția are mereu subiect: „It is…”, „It was…”, „It has…”.'],
]
const SPELL: Record<string, string> = {
  swiming: 'swimming',
  runing: 'running',
  becouse: 'because',
  beacause: 'because',
  realy: 'really',
  beautifull: 'beautiful',
  verry: 'very',
  wich: 'which',
  wether: 'weather',
  freind: 'friend',
  frend: 'friend',
  tomorow: 'tomorrow',
  untill: 'until',
  wanna: 'want to',
  gonna: 'going to',
}
/** Verificări simple pentru greșelile tipice ale românilor, când Claude nu e disponibil. */
export function grammarCheck(v: string) {
  const low = v.toLowerCase(),
    out = RULES.filter(([r]) => r.test(low)).map((r) => t(r[1]))
  if (/(^|[\s,.])i(\s|'|$)/.test(v)) out.push(t('„I” (eu) se scrie mereu cu literă mare.'))
  for (const w of low.match(/[a-z]+/g) ?? []) if (SPELL[w]) out.push(t('„{0}” se scrie „{1}”.', [w, SPELL[w]]))
  return [...new Set(out)]
}

export const LVC: Record<string, string> = { A1: 'var(--p6)', A2: 'var(--p2)', B1: 'var(--p1)', B2: 'var(--p3)' }
export const SECS = ['Cuvinte', 'Propoziții', 'Gramatică', 'Audio', 'Conversație', 'Citire'] as const
export const SC: Record<string, string> = {
  Cuvinte: 'var(--p2)',
  Propoziții: 'var(--p7)',
  Gramatică: 'var(--p1)',
  Audio: 'var(--p5)',
  Conversație: 'var(--p8)',
  Citire: 'var(--p3)',
}
/** [cuvinte, scris, propoziții, gramatică, audio, conversație] în funcție de minutele pe zi */
export const MIN: Record<number, number[]> = { 5: [4, 0, 2, 2, 2, 2], 10: [6, 2, 3, 3, 3, 3], 15: [8, 3, 4, 4, 4, 4], 20: [8, 4, 4, 4, 4, 4] }
export const PASS = 70
export const REQ = 8
export const IV = [1, 3, 7, 14, 30, 60]

/** Nota pentru un răspuns liber, după scorul 0-10. */
export function gradeOf(score: number): { label: string; cls: string } {
  if (score >= 9) return { label: t('Excelent'), cls: 'g4' }
  if (score >= 7) return { label: t('Foarte bine'), cls: 'g3' }
  if (score >= 5) return { label: t('Bine'), cls: 'g2' }
  return { label: t('Rău'), cls: 'g1' }
}

const QW = /^(what|where|when|why|who|whom|whose|how|which|do|does|did|are|is|am|was|were|can|could|would|will|shall|should|have|has|had|may|might)\b/i
/** Textul dictat arată ca o propoziție: literă mare la început, „I” mare și semnul potrivit la final.
 *  Recunoașterea vocii nu pune majuscule și punctuație, iar asta nu e o greșeală a celui care vorbește. */
export function tidy(t: string) {
  let s = t.replace(/\s+/g, ' ').trim()
  if (!s) return s
  s = s.replace(/\bi\b/g, 'I')
  s = s.charAt(0).toUpperCase() + s.slice(1)
  if (!/[.!?…]$/.test(s)) s += QW.test(s) ? '?' : '.'
  return s
}
