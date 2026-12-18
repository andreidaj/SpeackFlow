import type { Lesson, Level } from '../content/types'
import type { Pair } from '../lib/util'
import type { Langs } from '../lib/langs'

export type Score = Record<string, Pair>

export interface SessionRec {
  d: string
  id: string
  title: string
  mins: number
  score: Score
}

export interface Mistake {
  k: string
  t: string
  item?: unknown
  sec: string
  lid?: string
  d: string
  n: number
  fixed?: string | false
  q: string
  your: string
  right: string
  why: string
  topic?: string
}

/** Tot progresul unui utilizator (obiectul `S` din prototip). */
export interface State {
  level: Level | null
  mins: number | null
  done: Record<string, boolean>
  /** Cel mai înalt nivel deblocat (ales la început sau câștigat). Nivelurile de deasupra sunt blocate. */
  unlocked: Level | null
  learned: Record<string, string>
  days: Record<string, number>
  sessions: SessionRec[]
  mist: Mistake[]
  articles: { d: string; title: string; topic: string; lv: Level; p: number }[]
  xp: number
  xpw: Record<string, number>
  badges: Record<string, string>
  stars: Record<string, number>
  srs: Record<string, { b: number; due: string }>
  chal: Record<string, { ok: boolean }>
  interests: string[]
  intAsked: boolean
  speak: number
  /** numele ales pentru asistent (implicit „Max”) */
  aiName?: string
  /** lecțiile create de asistent doar pentru acest cont, după id-ul din catalog */
  myLessons?: Record<string, Lesson>
  /** când s-a pierdut fiecare viață (ms); o viață revine după o oră */
  lostLives?: number[]
  /** lecții terminate la rând azi, fără să rămâi fără vieți; la două primești o viață */
  lessonRow?: { d: string; n: number }
  /** limbile alese la început (nu se mai pot schimba) */
  langs?: Langs
  /** conversații față în față terminate */
  talk: number
  scen: number
  scenDone: Record<string, number>
  pron: number
  rescue: Record<string, number>
}

export const BLANK = (): State => ({
  level: null,
  unlocked: null,
  mins: null,
  done: {},
  learned: {},
  days: {},
  sessions: [],
  mist: [],
  articles: [],
  xp: 0,
  xpw: {},
  badges: {},
  stars: {},
  srs: {},
  chal: {},
  interests: [],
  intAsked: false,
  speak: 0,
  talk: 0,
  scen: 0,
  scenDone: {},
  pron: 0,
  rescue: {},
})
