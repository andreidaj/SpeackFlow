import type { Article, Lesson, Level } from '../content/types'
import type { Fix } from '../ui/common'
import { t } from '../lib/i18n'

export interface EvalResult {
  score: number
  good: string
  better: string
  /** sugestie prietenoasă, nu o greșeală */
  tip?: string
  fixes: Fix[]
}
export interface SpeechReport {
  score: number
  summary: string
  fixes: Fix[]
  links: string[]
  phrases: [string, string][]
  better: string
}
export interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
}
export interface ScenarioReply {
  reply: string
  fixes: Fix[]
  tip: string
}
export interface ScenarioScore {
  score: number
  summary: string
  done: boolean[]
  improve: string[]
}

/** Ce poate face Claude în aplicație. Toate cererile trec prin server, cheia API nu ajunge în browser. */
export interface AIClient {
  available(): boolean
  evalAnswer(lv: Level, question: string, answer: string, extra: string): Promise<EvalResult>
  analyzeSpeech(lv: Level, topic: string, text: string, secs: number): Promise<SpeechReport>
  scenarioTurn(scenarioId: string, lv: Level, history: ChatMsg[]): Promise<ScenarioReply>
  scenarioScore(scenarioId: string, lv: Level, history: ChatMsg[]): Promise<ScenarioScore>
  /** Conversație liberă, față în față, pe un subiect. */
  talkTurn(lv: Level, topic: string, history: ChatMsg[]): Promise<ScenarioReply>
  talkScore(lv: Level, topic: string, history: ChatMsg[]): Promise<SpeechReport>
  newArticle(lv: Level, topic: string): Promise<Article>
  /** O lecție nouă din catalog, creată doar pentru acest cont (interese, greșeli, nivel). */
  newLesson(req: LessonRequest): Promise<Lesson>
  /** Câte folosiri Claude mai ai azi. Nu consumă nimic. */
  quota(): Promise<Quota>
}

const off = () => Promise.reject({ code: 'no_claude' })
let client: AIClient = {
  available: () => false,
  evalAnswer: off,
  analyzeSpeech: off,
  scenarioTurn: off,
  scenarioScore: off,
  talkTurn: off,
  talkScore: off,
  newArticle: off,
  quota: off,
  newLesson: off,
}
export const ai = () => client
export const setAI = (c: AIClient) => (client = c)

/** Folosirile Claude rămase azi și, separat, conversațiile față în față rămase. */
export interface Quota {
  left: number
  limit: number
  talksLeft: number
  talkLimit: number
  lessonsLeft: number
  lessonLimit: number
}
export interface LessonRequest {
  id: string
  lv: Level
  title: string
  grammar: string
  interests: string[]
  /** greșeli recente: [ce ai scris, varianta corectă] */
  mistakes: [string, string][]
  name: string
}

export type AIError = { code?: string }
export function aiErrorMsg(e: unknown) {
  const code = (e as AIError)?.code
  if (code === 'rate_limited') return t('Ai cerut multe lucruri de la asistent în scurt timp. Așteaptă un minut și încearcă din nou.')
  if (code === 'daily_limit') return t('Ai folosit toate folosirile de azi (conversații, scenarii, articole). Revino mâine: lecțiile, cartonașele și recapitularea merg în continuare.')
  if (code === 'talk_limit') return t('Ai făcut azi toate conversațiile față în față. Revino mâine; până atunci poți încerca scenariile sau „Vorbește 60 de secunde”.')
  if (code === 'lesson_limit') return t('Ai creat azi cele 2 lecții noi. Mâine primești altele; până atunci poți reface lecțiile tale sau recapitula.')
  if (code === 'no_claude') return t('Asistentul nu e disponibil acum, așa că asta nu poate fi pregătit.')
  if (code === 'auth') return t('Ca să folosești asistentul, intră în cont.')
  return t('Nu am reușit de data asta. Încearcă din nou.')
}

let cached: Quota | null = null
const subs = new Set<(q: Quota | null) => void>()
/** Reîncarcă numărul de folosiri rămase (după o activitate nouă). */
export function refreshQuota() {
  if (!client.available()) return
  client
    .quota()
    .then((q) => {
      cached = q
      subs.forEach((f) => f(q))
    })
    .catch(() => {})
}
export const quotaSubscribe = (f: (q: Quota | null) => void) => {
  subs.add(f)
  f(cached)
  return () => void subs.delete(f)
}
