import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { diffOf, lessonById, topic } from '../content'
import { ORDER } from '../content/types'
import { getS } from '../state/store'
import { levelStat, nextLesson } from '../state/logic'
import { ErrCard, Stars } from '../ui/common'
import { paint, confetti } from '../lib/fx'
import { PASS, SC, pct, tot } from '../lib/util'
import { say } from '../lib/speech'
import { buildLesson, buildReview, buildSrs, finish, mark, type Result, type Run } from './run'
import { STEPS } from './Steps'
import { NotFound } from '../pages/Lessons'

export function LessonRoute() {
  const { id = '' } = useParams()
  const [sp] = useSearchParams()
  const l = lessonById(id)
  if (!l) return <NotFound />
  return <Player key={id + sp.get('greu')} build={() => buildLesson(l, sp.get('greu') === '1')} />
}
export function SrsRoute() {
  return <Player build={buildSrs} empty="/exerseaza" />
}
export function ReviewRoute() {
  return <Player build={buildReview} empty="/evolutie" />
}

function Player({ build, empty = '/' }: { build: () => Run | null; empty?: string }) {
  const nav = useNavigate()
  const [run] = useState(build)
  const [i, setI] = useState(0)
  const [res, setRes] = useState<Result | null>(null)
  const step = run?.steps[i]
  useEffect(() => {
    if (!run) nav(empty, { replace: true })
  }, [run, nav, empty])
  useEffect(() => {
    if (step && !res) paint(SC[step.sec])
  }, [step, res])
  if (!run) return null
  if (res) return <Summary run={run} res={res} />
  const s = step!
  const l = lessonById(s.lid) || lessonById(nextLesson())!
  const D = run.D || diffOf(l.lv)
  const Comp = STEPS[s.t]
  const next = () => {
    if (i + 1 >= run.steps.length) setRes(finish(run))
    else setI(i + 1)
  }
  return (
    <>
      <div className="lhead">
        <button className="ghost" aria-label="Ieși din lecție" onClick={() => nav('/')}>
          ✕
        </button>
        <div className="bar">
          <i style={{ width: (i / run.steps.length) * 100 + '%' }} />
        </div>
      </div>
      <div className="sec">
        {s.sec}
        {s.rec ? ' · recapitulare' : ''} · {run.title}
      </div>
      <div className="card" key={i}>
        <Comp run={run} step={s} l={l} D={D} mark={(ok, info) => mark(run, s, ok, info)} next={next} />
      </div>
    </>
  )
}

function Summary({ run, res }: { run: Run; res: Result }) {
  const nav = useNavigate()
  const S = getS()
  const { up, rv, star, old, mins, prevPct: pp } = res
  const LS = levelStat(S.level!),
    ni = ORDER[ORDER.indexOf(S.level!) + 1],
    nx = nextLesson(),
    p = pct(tot(run.score))
  useEffect(() => {
    paint('var(--p6)')
    if (up || p >= 70) setTimeout(confetti, 200)
  }, [up, p])
  return (
    <>
      {up && (
        <div className="card lvup">
          <span className="tag">Nivel nou</span>
          <div className="big">Ai urcat la {S.level}!</div>
          <p className="sub">
            Ai terminat {LS.req} lecții de {up} cu peste {PASS}% răspunsuri corecte. De acum exercițiile devin mai grele:
          </p>
          <ul className="wl">
            {diffOf(S.level).list.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      {!up && !rv && ni && LS.done >= LS.req && LS.p < PASS && (
        <div className="card">
          <span className="tag">Aproape de {ni}</span>
          <p className="mid" style={{ margin: 0 }}>
            Ai făcut destule lecții de {S.level}, dar ai {LS.p}% corect în total.
          </p>
          <p className="sub">Ca să urci la {ni} îți trebuie cel puțin {PASS}%. Repetă greșelile și refă lecțiile la care ai avut scorul cel mai mic.</p>
        </div>
      )}
      <div className="card">
        <span className="tag">
          {rv ? 'Repetare terminată' : 'Lecție terminată'} · {Math.round(mins)} min
        </span>
        <div className="big">{p}% corect</div>
        {!rv && (
          <div className="sumstars">
            <Stars n={star} />
            <span>
              {star > old
                ? `Ai câștigat ${star === 1 ? 'prima stea' : star === 2 ? 'a doua stea' : 'toate cele 3 stele'}!`
                : star < 3
                  ? run.hard
                    ? `Pentru următoarea stea ai nevoie de ${star >= 2 ? '90% și răspunsuri cu vocea la conversație' : 'cel puțin 70%'} în modul greu.`
                    : 'Refă lecția în modul greu ca să câștigi mai multe stele.'
                  : 'Ai toate stelele la lecția asta.'}
            </span>
          </div>
        )}
        <p className="sub">
          {pp === null
            ? 'Aceasta e prima ta lecție: de aici încolo vezi cum crești.'
            : p > pp
              ? `Mai bine decât data trecută (${pp}%). Bravo!`
              : p === pp
                ? `La fel ca data trecută (${pp}%).`
                : `Data trecută ai avut ${pp}%. ${rv ? 'Greșelile vechi sunt cele mai grele, de asta le repetăm.' : 'E normal să varieze: lecțiile noi sunt mai grele.'}`}
          {run.fixed ? (run.fixed === 1 ? ' Ai corectat o greșeală mai veche.' : ` Ai corectat ${run.fixed} greșeli mai vechi.`) : ''}
        </p>
        <table>
          <tbody>
            {Object.entries(run.score).map(([s, v]) => (
              <tr key={s}>
                <td>{s}</td>
                <td>
                  <b>{v[0]}</b> / {v[1]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rv && (
          <p style={{ margin: '16px 0 0' }}>
            <b>Cuvinte de legătură folosite în conversație:</b>{' '}
            {run.linkUsed.size
              ? [...run.linkUsed].map((w) => (
                  <span key={w}>
                    <mark>{w}</mark>{' '}
                  </span>
                ))
              : 'niciunul încă. Data viitoare încearcă „because” sau „however”.'}
          </p>
        )}
      </div>
      {run.errs.length > 0 && (
        <div className="card">
          <h2 style={{ fontSize: 22 }}>Unde ai greșit azi și de ce</h2>
          {run.errs.map((e, k) => (
            <ErrCard key={k} m={{ ...e, sec: '', n: 1 }} />
          ))}
          <p className="note">Le găsești și mai târziu în „Evoluția mea”, ca să le repeți.</p>
        </div>
      )}
      {run.ws.length > 0 && (
        <div className="card">
          <h2 style={{ fontSize: 22 }}>Cuvintele tale noi</h2>
          <table>
            <tbody>
              {run.ws.map(([e, r]) => (
                <tr key={e}>
                  <td>
                    <b>{e}</b>
                  </td>
                  <td>{r}</td>
                  <td>
                    <button className="ghost tiny" aria-label="Ascultă" onClick={() => say(e)}>
                      ▶
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="row">
        <button className="go" onClick={() => nav(lessonById(nx) ? `/lectie/${nx}` : `/lectii/${nx}`)}>
          Următoarea: {topic(nx)?.title}
        </button>
        <button onClick={() => nav('/evolutie')}>Evoluția mea</button>
        <button className="ghost" onClick={() => nav('/')}>
          Înapoi la plan
        </button>
      </div>
    </>
  )
}
