export type Level = 'A1' | 'A2' | 'B1' | 'B2'
export const ORDER: Level[] = ['A1', 'A2', 'B1', 'B2']

/** [engleză, română] */
export type Word = [string, string]
/** [propoziție în română, traducerea în engleză fără punctuație] */
export type Sentence = [string, string]
/** [propoziție cu ___, răspuns, variante, explicație „De ce?” opțională] */
/** [propoziția cu ___, răspunsul, variantele, de ce (opțional), traducerea în română (opțional)] */
export type GramQ = [string, string, string[], string?, string?]
/** [întrebare, răspuns corect, răspunsuri greșite, explicație opțională] */
export type ListenQ = [string, string, string[], string?]
/** [replica lui Max, indiciu în română, cuvinte-cheie, răspuns model] */
export type ConvTurn = [string, string, string[], string]

export interface Lesson {
  id: string
  lv: Level
  title: string
  gen?: boolean
  words: Word[]
  sent: Sentence[]
  gram: { name: string; rule: string; q: GramQ[] }
  listen: ListenQ[]
  conv: ConvTurn[]
}

export interface Topic {
  id: string
  lv: Level
  title: string
  grammar: string
}

export interface Diff {
  rate: number
  opts: number
  extra: number
  write: number
  minW: number
  hint: 'show' | 'btn'
  text: 'btn' | 'after'
  link: boolean
  list: string[]
}

export interface Challenge {
  kind: string
  question: string
  answer: string
  options: string[]
  why: string
}

export interface Rescue {
  cat: string
  en: string
  ro: string
  when: string
}

export interface Scenario {
  id: string
  title: string
  desc: string
  role: string
  goals: string[]
}

/** [întrebare, răspuns, variante, explicație] */
export type ArticleQ = [string, string, string[], string]

export interface Article {
  id: string
  lv: Level
  topic: string
  title: string
  intro: string
  p: string[]
  gl: Word[]
  qs: ArticleQ[]
  open: string
}

export interface BadgeMeta {
  id: string
  name: string
  desc: string
}

/** [întrebare, răspuns, variante, nivel] */
export type TestQ = [string, string, string[], Level]

export interface Content {
  topics: Topic[]
  lessons: Record<string, Lesson>
  why: Record<string, string>
  test: TestQ[]
  levels: Record<Level, [string, string]>
  diff: Record<Level, Diff>
  challenges: Challenge[]
  rescue: Rescue[]
  speakTopics: Record<string, string[]>
  pron: Record<Level, string[]>
  scenarios: Scenario[]
  badges: BadgeMeta[]
  interests: string[]
  fallbackArticle: Article
  /** Explicații în plus pentru o regulă de gramatică, după numele ei din catalog. */
  gramMore: Record<string, GramMore>
}

/** „Vezi mai mult” la o regulă de gramatică: un tabel (de ex. verbele neregulate). */
export interface GramMore {
  title: string
  intro?: string
  cols: string[]
  rows: string[][]
  /** Coloanele citite cu voce când apeși pe un rând. */
  speak: number[]
  note?: string
}
