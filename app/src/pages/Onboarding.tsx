import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { content } from '../content'
import { ORDER, type Level } from '../content/types'
import { getS, update, useApp } from '../state/store'
import { usePaint } from '../ui/common'
import { shuffle } from '../lib/util'
import { LANGS, langOf, type LangCode, type Langs } from '../lib/langs'
import { t as tr } from '../lib/i18n'

const Q = [
  { k: 'ui', en: 'Choose the app language', ro: 'În ce limbă să fie aplicația?' },
  { k: 'known', en: 'Which language do you speak?', ro: 'Ce limbă știi?' },
  { k: 'learn', en: 'Which language do you want to learn?', ro: 'Ce limbă vrei să înveți?' },
] as const
/** Primul pas: limba aplicației, limba ta și limba pe care o înveți. După „Continuă” nu se mai schimbă. */
export function LangPick() {
  usePaint('var(--p7)')
  const nav = useNavigate()
  const [st, setSt] = useState(0)
  const [pick, setPick] = useState<Partial<Langs>>({})
  const q = Q[st]
  if (getS().langs) return <Navigate to="/start/nivel" replace />
  const choose = (c: LangCode) => {
    const p = { ...pick, [q.k]: c }
    setPick(p)
    if (st < Q.length - 1) setSt(st + 1)
  }
  const done = Q.every((x) => pick[x.k])
  return (
    <div className="card">
      <span className="tag">Step {Math.min(st + 1, 3)} / 3</span>
      <h2 className="htitle">{q.en}</h2>
      <p className="sub">{q.ro}</p>
      <div className="opts two">
        {LANGS.map((l) => {
          const ok = l[q.k] && !(q.k === 'learn' && l.code === pick.known)
          return (
            <button key={l.code} className={`opt${pick[q.k] === l.code ? ' sel' : ''}`} disabled={!ok} onClick={() => choose(l.code)}>
              <b>
                {l.flag} {l.name}
              </b>
              {!ok && <small>{q.k === 'learn' && l.code === pick.known ? '—' : tr('coming soon · în curând')}</small>}
            </button>
          )
        })}
      </div>
      {st > 0 && (
        <div className="row">
          <button className="ghost" onClick={() => setSt(st - 1)}>
            ← Back
          </button>
        </div>
      )}
      {done && (
        <>
          <p className="note">
            {Q.map((x) => `${langOf(pick[x.k])?.flag} ${langOf(pick[x.k])?.name}`).join(' · ')}. Atenție: după ce continui, limbile nu se mai pot schimba.
          </p>
          <div className="row">
            <button
              className="go big3d"
              onClick={() => {
                update((s) => (s.langs = pick as Langs))
                nav('/start/nivel')
              }}
            >{tr('Continuă')}</button>
          </div>
        </>
      )}
    </div>
  )
}

export function LevelPick() {
  usePaint('var(--p7)')
  const nav = useNavigate()
  const L = content().levels
  return (
    <div className="card">
      <span className="tag">{tr('Pasul 2 din 4')}</span>
      <h2 className="htitle">{tr('Cât de bine știi engleza acum?')}</h2>
      <p className="sub">{tr('Alege ce ți se potrivește. Poți schimba oricând.')}</p>
      <div className="opts">
        {(Object.keys(L) as Level[]).map((k) => (
          <button
            key={k}
            className="opt"
            onClick={() => {
              update((s) => {
                s.level = k
                s.unlocked = k
              })
              nav('/start/minute')
            }}
          >
            <b>
              <span className={`lv ${k}`}>{k}</span>
              {tr(L[k][0])}
            </b>
            <small>{tr(L[k][1])}</small>
          </button>
        ))}
        <button className="opt" onClick={() => nav('/start/test')}>
          <b>{tr('Nu știu sigur')}</b>
          <small>{tr('Fă un test rapid de 8 întrebări și îți recomand eu nivelul')}</small>
        </button>
      </div>
    </div>
  )
}

/** Testul de plasare. `after` = unde mergi după rezultat. */
export function LevelTest({ after = '/start/minute' }: { after?: string }) {
  usePaint('var(--p7)')
  const nav = useNavigate()
  const T = content().test
  const [i, setI] = useState(0)
  const [sc, setSc] = useState<Record<Level, number>>({ A1: 0, A2: 0, B1: 0, B2: 0 })
  const [lv, setLv] = useState<Level | null>(null)

  if (lv)
    return (
      <div className="card">
        <span className="tag">{tr('Rezultat')}</span>
        <div className="big">
          {content().levels[lv][0]} · {lv}
        </div>
        <p className="sub">{tr('Ai răspuns corect la {0} din {1}. Pornim de aici: dacă e prea ușor sau prea greu, schimbi nivelul din Profil.', [sc.A1 + sc.A2 + sc.B1 + sc.B2, T.length])}</p>
        <div className="row">
          <button className="go" onClick={() => nav(after)}>{tr('Mai departe')}</button>
        </div>
      </div>
    )

  const [q, a, o, qlv] = T[i]
  const answer = (x: string) => {
    const s = { ...sc }
    if (x === a) s[qlv]++
    setSc(s)
    if (i + 1 < T.length) return setI(i + 1)
    const r: Level =
      s.A1 === 2 && s.A2 === 2 && s.B1 === 2 && s.B2 > 0 ? 'B2' : s.A1 === 2 && s.A2 === 2 && s.B1 > 0 ? 'B1' : s.A1 === 2 && s.A2 > 0 ? 'A2' : 'A1'
    update((st) => {
      st.level = r
      // testul poate debloca un nivel mai sus, dar nu blochează ce ai câștigat deja
      if (!st.unlocked || ORDER.indexOf(r) > ORDER.indexOf(st.unlocked)) st.unlocked = r
    })
    setLv(r)
  }
  return (
    <div className="card" key={i}>
      <span className="tag">{tr('Test de nivel · {0} din {1}', [i + 1, T.length])}</span>
      <div className="mid">{q}</div>
      <div className="opts">
        {shuffle(o).map((x) => (
          <button key={x} onClick={() => answer(x)}>
            {x}
          </button>
        ))}
      </div>
    </div>
  )
}

export function MinutesPick() {
  usePaint('var(--p7)')
  const nav = useNavigate()
  const { S } = useApp()
  const opts: [number, string, string][] = [
    [5, tr('Pe fugă'), tr('4 cuvinte, 2 replici')],
    [10, tr('Constant'), tr('6 cuvinte, 3 replici')],
    [15, tr('Serios'), tr('8 cuvinte, 4 replici')],
    [20, tr('Intens'), tr('+ recapitulare din lecțiile trecute')],
  ]
  return (
    <div className="card">
      <span className="tag">{tr('Pasul 3 din 4')}</span>
      <h2 className="htitle">{tr('Cât timp vrei să înveți pe zi?')}</h2>
      <p className="sub">{tr('Lecția se adaptează: cu mai multe minute primești mai multe cuvinte, exerciții și replici în conversație.')}</p>
      <div className="opts two">
        {opts.map(([m, t, d]) => (
          <button
            key={m}
            className={`opt${S.mins === m ? ' sel' : ''}`}
            onClick={() => {
              update((s) => (s.mins = m))
              nav(S.intAsked ? '/' : '/start/interese')
            }}
          >
            <b>{tr('{0} minute · {1}', [m, t])}</b>
            <small>{d}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Interests({ first }: { first?: boolean }) {
  usePaint('var(--p3)')
  const nav = useNavigate()
  const { S } = useApp()
  const [sel, setSel] = useState(() => new Set(S.interests))
  const toggle = (t: string) => {
    const n = new Set(sel)
    if (n.has(t)) n.delete(t)
    else n.add(t)
    setSel(n)
  }
  return (
    <div className="card">
      <span className="tag">{first ? tr('Pasul 4 din 4') : tr('Interesele tale')}</span>
      <h2 className="htitle">{tr('Ce îți place?')}</h2>
      <p className="sub">{tr('Alege câte vrei. Subiectele de vorbit, scenariile și articolele vor fi despre lucrurile astea.')}</p>
      <div className="chips">
        {content().interests.map((x) => (
          <button key={x} className={`chip${sel.has(x) ? ' sel' : ''}`} onClick={() => toggle(x)}>
            {tr(x)}
          </button>
        ))}
      </div>
      <div className="row">
        <button
          className="go"
          onClick={() => {
            update((s) => {
              s.interests = [...sel]
              s.intAsked = true
            })
            nav(first ? '/' : '/profil')
          }}
        >
          {sel.size ? tr('Gata') : tr('Sari peste')}
        </button>
      </div>
    </div>
  )
}
