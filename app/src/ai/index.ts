import type { Article, Level } from '../content/types'
import type { Fix } from '../ui/common'

export interface EvalResult {
  score: number
  good: string
  better: string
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
}
export const ai = () => client
export const setAI = (c: AIClient) => (client = c)

export type AIError = { code?: string }
export function aiErrorMsg(e: unknown) {
  const code = (e as AIError)?.code
  if (code === 'rate_limited') return 'Ai cerut multe lucruri de la Claude în scurt timp. Așteaptă un minut și încearcă din nou.'
  if (code === 'daily_limit') return 'Ai folosit toate corectările cu Claude de azi. Revino mâine: lecțiile, cartonașele și recapitularea merg în continuare.'
  if (code === 'no_claude') return 'Claude nu e disponibil acum, așa că asta nu poate fi pregătit.'
  if (code === 'auth') return 'Ca să folosești Claude, intră în cont.'
  return 'Nu am reușit de data asta. Încearcă din nou.'
}
