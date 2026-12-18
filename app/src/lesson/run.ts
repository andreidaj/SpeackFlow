import { diffOf, lessonById } from '../content'
import type { ConvTurn, Diff, GramQ, Lesson, Level, ListenQ, Sentence, Word } from '../content/types'
import { addXP, checkBadges, lessonForLife, openMistakes, srsAdd, srsDue, tryLevelUp } from '../state/logic'
import { getS, save } from '../state/store'
import type { Score } from '../state/types'
import { MIN, pct, shuffle, today, tot } from '../lib/util'
import { t } from '../lib/i18n'

export type StepT = 'word' | 'write' | 'tiles' | 'trans' | 'gap' | 'rule' | 'gram' | 'listen' | 'conv' | 'srs'
export interface Step {
  t: StepT
  sec: string
  lid: string
  w?: Word
  s?: Sentence
  q?: GramQ | ListenQ
  turns?: ConvTurn[]
  rec?: boolean
}
export interface Info {
  q: string
  your: string
  right: string
  why: string
  topic?: string
}

/** O sesiune de exerciții: lecție, recapitulare sau repetarea greșelilor. */
export interface Run {
  id: string
  title: string
  lv: Level
  steps: Step[]
  ws: Word[]
  score: Score
  start: number
  linkUsed: Set<string>
  errs: Info[]
  D?: Diff
  fixed: number
}

const base = (id: string, title: string, lv: Level, steps: Step[], ws: Word[] = [], D?: Diff): Run => ({
  id,
  title,
  lv,
  steps,
  ws,
  score: {},
  start: Date.now(),
  linkUsed: new Set(),
  errs: [],
  D,
  fixed: 0,
})

export function buildLesson(l: Lesson): Run {
  const S = getS(),
    n = MIN[S.mins || 10],
    D = diffOf(l.lv),
    ws = shuffle(l.words).slice(0, n[0]),
    st: Step[] = [],
    lid = l.id
  ws.forEach((w) => st.push({ t: 'word', w, sec: 'Cuvinte', lid }))
  ws.slice(0, Math.max(n[1], Math.min(ws.length, n[1] + D.write))).forEach((w) => st.push({ t: 'write', w, sec: 'Cuvinte', lid }))
  // propoziții: câteva cu piese, apoi traduci singur (scris sau vorbit), apoi completezi cuvântul lipsă
  const sents = shuffle(l.sent),
    nt = Math.max(1, Math.ceil(n[2] / 2))
  sents.slice(0, nt).forEach((s) => st.push({ t: 'tiles', s, sec: 'Propoziții', lid }))
  ;(sents.length > nt ? sents.slice(nt, nt + 2) : sents.slice(0, 1)).forEach((s) => st.push({ t: 'trans', s, sec: 'Propoziții', lid }))
  shuffle(l.sent)
    .slice(0, Math.min(2, n[2]))
    .forEach((s) => st.push({ t: 'gap', s, sec: 'Propoziții', lid }))
  st.push({ t: 'rule', sec: 'Gramatică', lid })
  l.gram.q.slice(0, n[3]).forEach((q) => st.push({ t: 'gram', q, sec: 'Gramatică', lid }))
  l.listen.slice(0, n[4]).forEach((q) => st.push({ t: 'listen', q, sec: 'Audio', lid }))
  // conversația e mai scurtă acum că ai exercițiile de traducere
  st.push({ t: 'conv', turns: l.conv.slice(0, Math.min(3, n[5])), sec: 'Conversație', lid })
  if (S.mins === 20) {
    const own = new Set(l.words.map((w) => w[0]))
    shuffle(Object.entries(S.learned).filter(([e]) => !own.has(e)))
      .slice(0, 4)
      .forEach((w) => st.push({ t: 'write', w: w as Word, sec: 'Cuvinte', lid, rec: true }))
  }
  return base(l.id, l.title, l.lv, st, ws, D)
}

export function buildSrs(): Run | null {
  const S = getS(),
    due = srsDue().slice(0, 15)
  if (!due.length) return null
  return base(
    'srs',
    t('Recapitulare cuvinte'),
    S.level!,
    due.map(([e]) => ({ t: 'srs', w: [e, S.learned[e]], sec: 'Cuvinte', lid: '' })),
  )
}

export function buildReview(): Run | null {
  const items = openMistakes()
    .filter((m) => m.t !== 'conv' && m.lid && lessonById(m.lid))
    .slice(-10)
    .reverse()
  if (!items.length) return null
  return base(
    'review',
    t('Repetă greșelile'),
    getS().level!,
    items.map((m) => {
      const key = m.t === 'word' || m.t === 'write' ? 'w' : m.t === 'tiles' || m.t === 'trans' || m.t === 'gap' ? 's' : 'q'
      return { t: m.t as StepT, [key]: m.item, sec: m.sec, lid: m.lid! }
    }),
  )
}

const keyOf = (s: Step) => s.t + '|' + JSON.stringify(s.w || s.s || s.q)

/** Notează un răspuns: scor, XP și lista de greșeli (o greșeală dispare când răspunzi corect la ea). */
export function mark(run: Run, s: Step, ok: boolean, info: Info | null) {
  const S = getS()
  run.score[s.sec] = run.score[s.sec] || [0, 0]
  run.score[s.sec][1]++
  if (ok) {
    run.score[s.sec][0]++
    addXP(s.t === 'srs' ? 5 : 10)
  }
  if (s.t !== 'srs') {
    if (s.t === 'conv') {
      if (info && info.why) {
        run.errs.push(info)
        S.mist.push({ k: 'x|' + Date.now() + Math.random(), t: 'conv', sec: s.sec, lid: s.lid, d: today(), n: 1, ...info })
      }
    } else {
      const k = keyOf(s),
        m = S.mist.find((x) => x.k === k)
      if (ok) {
        if (m && !m.fixed) {
          m.fixed = today()
          run.fixed++
        }
      } else if (info) {
        run.errs.push(info)
        if (m) {
          m.n++
          m.fixed = false
          Object.assign(m, info, { d: today() })
        } else S.mist.push({ k, t: s.t, item: s.w || s.s || s.q, sec: s.sec, lid: s.lid, d: today(), n: 1, ...info })
      }
    }
  }
  save()
}

export interface Result {
  mins: number
  /** cea mai bună notă la lecția asta, în stele */
  star: number
  old: number
  /** stelele câștigate acum */
  earned: number
  wrong: number
  /** ai primit o viață pentru două lecții la rând */
  life: boolean
  up: Level | null
  rv: boolean
  prevPct: number | null
}

/** Stelele unei lecții: fără greșeli = 3, cel mult jumătate din întrebări greșite = 2, mai mult de jumătate = 1. */
export const starsFor = (wrong: number, total: number) => (wrong === 0 ? 3 : wrong * 2 <= total ? 2 : 1)

/** Încheie sesiunea: stele, XP, cuvinte învățate, nivel nou. Se apelează o singură dată. */
export function finish(run: Run): Result {
  const S = getS(),
    mins = Math.max(1, (Date.now() - run.start) / 60000),
    rv = run.id === 'review' || run.id === 'srs'
  const [right, total] = tot(run.score),
    wrong = total - right
  let star = 0,
    old = 0,
    earned = 0,
    life = false
  if (!rv) {
    S.done[run.id] = true
    run.ws.forEach(([e, r]) => {
      S.learned[e] = r
      srsAdd(e)
    })
    old = S.stars[run.id] || 0
    earned = starsFor(wrong, total)
    star = Math.max(old, earned)
    S.stars[run.id] = star
    addXP(50 + (star - old) * 30)
  } else addXP(15)
  const prev = S.sessions[S.sessions.length - 1]
  S.days[today()] = (S.days[today()] || 0) + mins
  S.sessions.push({ d: today(), id: run.id, title: run.title, mins: Math.round(mins), score: run.score })
  const up = rv ? null : tryLevelUp()
  if (!rv) life = lessonForLife()
  save()
  setTimeout(checkBadges, 600)
  return { mins, star, old, earned, wrong, life, up, rv, prevPct: prev ? pct(tot(prev.score)) : null }
}

