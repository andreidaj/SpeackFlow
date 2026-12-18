import { content, lessonById, setOwnLessons } from '../content'
import { ai } from '../ai'
import { ORDER, type Level } from '../content/types'
import { addDays, dkey, pct, today, tot, weekKey } from '../lib/util'
import { confetti } from '../lib/fx'
import { toast } from '../ui/toast'
import { getS, save } from './store'
import type { Mistake, State } from './types'
import { t } from '../lib/i18n'

/* ---------- XP, insigne, clasament ---------- */
let onXP: (() => void) | null = null
/** Partea de cont o folosește ca să actualizeze clasamentul. */
export const setXPHook = (f: (() => void) | null) => (onXP = f)

export function addXP(n: number) {
  if (!n) return
  const S = getS(),
    w = weekKey()
  S.xp = (S.xp || 0) + n
  S.xpw[w] = (S.xpw[w] || 0) + n
  onXP?.()
}

export function streak(S: State = getS()) {
  let n = 0
  const d = new Date()
  if (!S.days[today()]) d.setDate(d.getDate() - 1)
  while (S.days[dkey(d)]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

const isLesson = (id: string) => /^[ab]\d/.test(id)
const RULES: Record<string, (s: State) => boolean> = {
  first: (s) => s.sessions.some((x) => isLesson(x.id)),
  streak3: (s) => streak(s) >= 3,
  streak7: (s) => streak(s) >= 7,
  streak30: (s) => streak(s) >= 30,
  w50: (s) => Object.keys(s.learned).length >= 50,
  w200: (s) => Object.keys(s.learned).length >= 200,
  perfect: (s) => s.sessions.some((x) => isLesson(x.id) && pct(tot(x.score)) === 100),
  star3: (s) => Object.values(s.stars || {}).some((v) => v >= 3),
  speak5: (s) => (s.speak || 0) >= 5,
  scen3: (s) => (s.scen || 0) >= 3,
  pron10: (s) => (s.pron || 0) >= 10,
  art5: (s) => s.articles.length >= 5,
  xp1000: (s) => (s.xp || 0) >= 1000,
  b1: (s) => ORDER.indexOf(s.level as Level) >= 2,
}

export function checkBadges() {
  const S = getS()
  const got = content().badges.filter((b) => !S.badges[b.id] && RULES[b.id]?.(S))
  got.forEach((b, i) => {
    S.badges[b.id] = today()
    setTimeout(
      () =>
        toast(
          <>
            <b>{t('Insignă nouă!')}</b> {t(b.name)}
          </>,
          'badge',
        ),
      400 + i * 900,
    )
  })
  if (got.length) {
    save()
    setTimeout(confetti, 300)
  }
}

/* ---------- repetare la intervale ---------- */
export function srsAdd(e: string) {
  const S = getS()
  if (!S.srs[e]) S.srs[e] = { b: 0, due: addDays(1) }
}
export function srsDue(): [string, { b: number; due: string }][] {
  const S = getS()
  Object.keys(S.learned).forEach((e) => {
    if (!S.srs[e]) S.srs[e] = { b: 0, due: today() }
  })
  return Object.entries(S.srs)
    .filter(([e, v]) => S.learned[e] && v.due <= today())
    .sort((a, b) => (a[1].due < b[1].due ? -1 : 1))
}

/* ---------- niveluri ---------- */
export const avail = (id: string) => !!lessonById(id)
setOwnLessons((id) => getS().myLessons?.[id] ?? null)

/** Lecțiile noi se creează pe rând: următoarea din nivel, după ce le-ai terminat pe cele de dinainte. */
export function nextToCreate(lv: Level) {
  const S = getS(),
    ts = content().topics.filter((t) => t.lv === lv)
  for (const t of ts) {
    if (!avail(t.id)) return t.id
    if (!S.done[t.id]) return null
  }
  return null
}
/** Câte lecții pot fi create pe zi pentru un cont (se verifică și pe server). */
export const LESSONS_PER_DAY = 2

/** Cel mai bun scor (în %) obținut vreodată la o lecție. */
export const bestPct = (id: string) =>
  getS()
    .sessions.filter((x) => x.id === id)
    .reduce((m, x) => Math.max(m, pct(tot(x.score))), 0)

/** Cel mai înalt nivel deblocat. */
export const unlockedLevel = (): Level => {
  const S = getS()
  const u = S.unlocked && ORDER.includes(S.unlocked) ? S.unlocked : null
  const l = (S.level as Level) || 'A1'
  return u && ORDER.indexOf(u) >= ORDER.indexOf(l) ? u : l
}
export const isUnlocked = (lv: Level) => ORDER.indexOf(lv) <= ORDER.indexOf(unlockedLevel())

/**
 * Situația unui nivel. Nivelul următor se deblochează când:
 *  - ai terminat toate lecțiile disponibile ale nivelului, SAU
 *  - ai mai mult de jumătate dintre ele cu punctaj maxim (100%).
 */
export function levelStat(lv: Level) {
  const S = getS(),
    ts = content().topics.filter((t) => t.lv === lv),
    // cu asistentul, toate lecțiile nivelului pot exista (se creează pe rând), deci toate contează
    av = ai().available() ? ts : ts.filter((t) => avail(t.id)),
    done = av.filter((t) => S.done[t.id]).length,
    perfect = av.filter((t) => bestPct(t.id) >= 100).length,
    half = Math.floor(av.length / 2) + 1,
    t = S.sessions
      .filter((s) => ts.some((x) => x.id === s.id))
      .reduce<[number, number]>(
        (a, s) => {
          const x = tot(s.score)
          return [a[0] + x[0], a[1] + x[1]]
        },
        [0, 0],
      )
  const complete = av.length > 0 && (done >= av.length || perfect >= half)
  return { total: ts.length, avail: av.length, done, perfect, half, complete, p: pct(t) }
}

/** Progresul spre deblocarea nivelului următor, în procente (cea mai apropiată dintre cele două căi). */
export function levelProgress(lv: Level) {
  const st = levelStat(lv)
  if (!st.avail) return 0
  return Math.round(Math.min(1, Math.max(st.done / st.avail, st.perfect / st.half)) * 100)
}

/** Textul scurt cu ce trebuie făcut ca să treci de nivel. */
export function levelRule(lv: Level) {
  const st = levelStat(lv)
  return t('termină toate cele {0} lecții ({1}/{2}) sau fă {3} dintre ele cu 100% ({4}/{5})', [st.avail, st.done, st.avail, st.half, st.perfect, st.half])
}

/** După o lecție: dacă nivelul curent e gata și e cel mai înalt deblocat, urci la următorul. */
export function tryLevelUp(): Level | null {
  const S = getS(),
    cur = S.level as Level,
    i = ORDER.indexOf(cur)
  if (i < 0 || i >= ORDER.length - 1) return null
  if (cur !== unlockedLevel()) return null
  if (!levelStat(cur).complete) return null
  S.level = ORDER[i + 1]
  S.unlocked = ORDER[i + 1]
  return cur
}

export const lastPct = (id: string) => {
  const s = getS()
    .sessions.filter((x) => x.id === id)
    .pop()
  return s ? pct(tot(s.score)) : 0
}

/** Lecția recomandată acum. */
/** Numele asistentului, ales de utilizator în Profil (implicit „Max”). */
export const botName = () => (getS().aiName || '').trim() || 'Max'
/** Replicile scrise în lecții folosesc „Max”; le arătăm cu numele ales. */
export const withBot = (t: string) => t.replace(/\bMax\b/g, botName())

/* ---------- vieți ---------- */
export const MAX_LIVES = 5
export const LIFE_MS = 60 * 60 * 1000
/** Viețile de acum și când revine următoarea. Fiecare viață pierdută revine după o oră. */
export function lives() {
  const now = Date.now(),
    lost = (getS().lostLives || []).filter((t) => t > now - LIFE_MS).sort((a, b) => a - b)
  const n = Math.max(0, MAX_LIVES - lost.length)
  return { n, nextAt: lost.length ? lost[0] + LIFE_MS : 0 }
}
/** Anunță pierderea (-1) sau câștigarea (+1) unei vieți, pentru animații. */
const lifeSubs = new Set<(d: 1 | -1) => void>()
export const onLife = (f: (d: 1 | -1) => void) => {
  lifeSubs.add(f)
  return () => {
    lifeSubs.delete(f)
  }
}
const activeLost = () => (getS().lostLives || []).filter((x) => x > Date.now() - LIFE_MS)

/** Un răspuns greșit costă o viață. La 0 nu mai scade nimic: termini ce ai început. */
export function loseLife() {
  const S = getS(),
    lost = activeLost()
  if (lost.length >= MAX_LIVES) return
  S.lostLives = [...lost, Date.now()]
  // ai rămas fără vieți: numărătoarea lecțiilor la rând o ia de la capăt
  if (S.lostLives.length >= MAX_LIVES) S.lessonRow = undefined
  save()
  lifeSubs.forEach((f) => f(-1))
}
/** O conversație (Max, scenarii) sau un răspuns liber costă o viață doar dacă nota e sub 5; greșelile mici nu costă. */
export const lifeForScore = (score: number) => {
  if (score < 5) loseLife()
}
/** La fiecare două lecții terminate la rând în aceeași zi primești o viață, dacă îți lipsește. Întoarce `true` dacă ai primit. */
export function lessonForLife() {
  const S = getS(),
    n = (S.lessonRow?.d === today() ? S.lessonRow.n : 0) + 1
  const lost = activeLost().sort((x, y) => x - y)
  if (n < 2 || !lost.length) {
    S.lessonRow = { d: today(), n: Math.min(n, 1) }
    save()
    return false
  }
  // se întoarce viața pe care ai fi așteptat-o cel mai mult
  S.lostLives = lost.slice(0, -1)
  S.lessonRow = { d: today(), n: 0 }
  save()
  lifeSubs.forEach((f) => f(1))
  return true
}

export function nextLesson() {
  const S = getS(),
    ts = content().topics.filter((t) => t.lv === S.level)
  return (
    ts.find((t) => !S.done[t.id] && avail(t.id)) ||
    ts.filter((t) => S.done[t.id]).sort((a, b) => lastPct(a.id) - lastPct(b.id))[0] ||
    ts[0]
  ).id
}

export const openMistakes = () => getS().mist.filter((m) => !m.fixed)

/** Cartonașele: întâi cuvintele greșite la lecții (cele mai recente primele), apoi cele mai puțin fixate.
 *  Un cuvânt iese dintre cele greșite când răspunzi corect la el. Restul se schimbă la fiecare amestecare. */
export function wordCards(max = 24): { w: [string, string]; miss: number }[] {
  const S = getS(),
    miss = new Map<string, { w: [string, string]; miss: number }>()
  ;[...openMistakes()]
    .reverse()
    .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
    .forEach((m) => {
      if (m.t !== 'word' && m.t !== 'write') return
      const [en, ro] = m.item as [string, string],
        old = miss.get(en)
      if (old) old.miss += m.n
      else miss.set(en, { w: [en, ro], miss: m.n })
    })
  const rest = Object.entries(S.learned)
    .filter(([en]) => !miss.has(en))
    // cuvintele noi sau greșite la recapitulare au treapta mică, deci ies mai des
    .map((w) => ({ w: w as [string, string], miss: 0, k: (S.srs[w[0]]?.b ?? 0) + Math.random() * 2 }))
    .sort((a, b) => a.k - b.k)
  // cel puțin o treime din cartonașe rămân pentru celelalte cuvinte, dacă există
  const bad = [...miss.values()].slice(0, Math.max(Math.ceil((max * 2) / 3), max - rest.length))
  return [...bad, ...rest.slice(0, max - bad.length).map(({ w, miss }) => ({ w, miss }))]
}

export function addMist(e: Partial<Mistake> & { q: string; your: string; right: string; why: string; sec: string }) {
  getS().mist.push({ k: 'x|' + Date.now() + Math.random(), t: 'conv', d: today(), n: 1, ...e })
}

/* ---------- provocarea zilei ---------- */
export function challengeToday() {
  const list = content().challenges,
    n = Math.floor(new Date(today() + 'T12:00:00').getTime() / 864e5)
  return list[n % list.length]
}
