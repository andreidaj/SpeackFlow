import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { diffOf, lessonById, topic } from '../content'
import { ORDER } from '../content/types'
import { getS } from '../state/store'
import { isUnlocked, levelProgress, levelRule, lives, loseLife, MAX_LIVES, nextLesson, unlockedLevel } from '../state/logic'
import { ErrCard, Stars } from '../ui/common'
import { paint, confetti } from '../lib/fx'
import { SC, pct, tot } from '../lib/util'
import { say } from '../lib/speech'
import { buildLesson, buildReview, buildSrs, finish, mark, type Result, type Run } from './run'
import { STEPS } from './Steps'
import { NotFound } from '../pages/Lessons'
import { t, tx } from '../lib/i18n'

export function LessonRoute() {
  const { id = '' } = useParams()
  const [sp] = useSearchParams()
  const l = lessonById(id)
  if (!l) return <NotFound />
  if (!isUnlocked(l.lv)) return <Navigate to={'/lectii/' + id} replace />
  if (!lives().n) return <NoLives />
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
  // viețile contează doar în lecții (nu la recapitulare)
  const lessonRun = !!run && run.id !== 'srs' && run.id !== 'review'
  const [hearts, setHearts] = useState(() => lives().n)
  const [out, setOut] = useState(false)
  const step = run?.steps[i]
  useEffect(() => {
    if (!run) nav(empty, { replace: true })
  }, [run, nav, empty])
  useEffect(() => {
    if (step && !res) paint(SC[step.sec])
  }, [step, res])
  if (!run) return null
  if (res) return <Summary run={run} res={res} />
  if (out) return <NoLives />
  const s = step!
  const l = lessonById(s.lid) || lessonById(nextLesson())!
  const D = run.D || diffOf(l.lv)
  const Comp = STEPS[s.t]
  const next = () => {
    if (lessonRun && hearts <= 0) return setOut(true)
    if (i + 1 >= run.steps.length) setRes(finish(run))
    else setI(i + 1)
  }
  return (
    <>
      <div className="lhead">
        <button className="ghost" aria-label={t('Ieși din lecție')} onClick={() => nav('/')}>
          ✕
        </button>
        <div className="bar">
          <i style={{ width: (i / run.steps.length) * 100 + '%' }} />
        </div>
        {lessonRun && <Hearts n={hearts} />}
      </div>
      <div className="sec">
        {t(s.sec)}
        {s.rec ? t(' · recapitulare') : ''} · {run.title}
      </div>
      <div className="card" key={i}>
        <Comp run={run} step={s} l={l} D={D} mark={(ok, info) => {
            mark(run, s, ok, info)
            if (!ok && lessonRun) setHearts(loseLife())
          }} next={next} />
      </div>
    </>
  )
}

/** Viețile, ca inimi: pline câte ai, goale câte ai pierdut. */
export function Hearts({ n }: { n: number }) {
  return (
    <span className="hearts" title={t('{0} din {1} vieți', [n, MAX_LIVES])} aria-label={t('{0} din {1} vieți', [n, MAX_LIVES])}>
      {Array.from({ length: MAX_LIVES }, (_, k) => (
        <i key={k} className={k < n ? 'on' : ''}>
          ♥
        </i>
      ))}
    </span>
  )
}

/** Fără vieți: aștepți să se reîncarce (o viață pe oră). */
export function NoLives() {
  const nav = useNavigate()
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    paint('var(--p1)')
  }, [])
  const { n, nextAt } = lives()
  const left = Math.max(0, nextAt - Date.now()),
    mm = Math.floor(left / 60000),
    ss = Math.floor((left % 60000) / 1000)
  return (
    <div className="card nolives">
      <span className="tag">{t('Vieți')}</span>
      <Hearts n={n} />
      {n ? (
        <>
          <div className="big">{t('Ai din nou')}{' '}{n === 1 ? t('o viață') : t('{0} vieți', [n])}!</div>
          <div className="row">
            <button className="go" onClick={() => nav('/lectii')}>{t('Înapoi la lecții')}</button>
          </div>
        </>
      ) : (
        <>
          <div className="big">{t('Ai rămas fără vieți')}</div>
          <p className="sub">{tx('Fiecare greșeală dintr-o lecție costă o viață, iar o viață revine după o oră. Următoarea viață vine în {0}.', [<b>
              {mm}:{String(ss).padStart(2, '0')}
            </b>])}</p>
          <p className="sub">{t('Până atunci poți recapitula cuvintele, care nu costă vieți.')}</p>
          <div className="row">
            <button className="go" onClick={() => nav('/exerseaza')}>{t('Recapitulează')}</button>
            <button className="glassbtn" onClick={() => nav('/')}>{t('Acasă')}</button>
          </div>
        </>
      )}
    </div>
  )
}

function Summary({ run, res }: { run: Run; res: Result }) {
  const nav = useNavigate()
  const S = getS()
  const { up, rv, star, old, mins, prevPct: pp } = res
  const ni = ORDER[ORDER.indexOf(S.level!) + 1],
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
          <span className="tag">{t('Nivel nou')}</span>
          <div className="big">{tx('Ai urcat la {0}!', [S.level])}</div>
          <p className="sub">{tx('Ai terminat nivelul {0}, așa că s-a deblocat {1}. De acum exercițiile devin mai grele:', [up, S.level])}</p>
          <ul className="wl">
            {diffOf(S.level).list.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      {!up && !rv && ni && S.level === unlockedLevel() && (
        <div className="card">
          <span className="tag">{t('Spre {0} · {1}%', [ni, levelProgress(S.level!)])}</span>
          <p className="sub" style={{ margin: 0 }}>{t('Ca să deblochezi {0}: {1}.', [ni, levelRule(S.level!)])}</p>
        </div>
      )}
      <div className="card">
        <span className="tag">
          {rv ? t('Repetare terminată') : t('Lecție terminată')} · {Math.round(mins)}{' '}{t('min')}</span>
        <div className="big">{t('{0}% corect', [p])}</div>
        {!rv && (
          <div className="sumstars">
            <Stars n={star} />
            <span>
              {star > old
                ? t('Ai câștigat {0}!', [star === 1 ? 'prima stea' : star === 2 ? 'a doua stea' : 'toate cele 3 stele'])
                : star < 3
                  ? run.hard
                    ? t('Pentru următoarea stea ai nevoie de {0} în modul greu.', [star >= 2 ? t('90% și răspunsuri cu vocea la conversație') : t('cel puțin 70%')])
                    : t('Refă lecția în modul greu ca să câștigi mai multe stele.')
                  : t('Ai toate stelele la lecția asta.')}
            </span>
          </div>
        )}
        <p className="sub">
          {pp === null
            ? t('Aceasta e prima ta lecție: de aici încolo vezi cum crești.')
            : p > pp
              ? t('Mai bine decât data trecută ({0}%). Bravo!', [pp])
              : p === pp
                ? t('La fel ca data trecută ({0}%).', [pp])
                : t('Data trecută ai avut {0}%.', [pp]) + ' ' + (rv ? t('Greșelile vechi sunt cele mai grele, de asta le repetăm.') : t('E normal să varieze: lecțiile noi sunt mai grele.'))}
          {run.fixed ? (run.fixed === 1 ? t(' Ai corectat o greșeală mai veche.') : t(' Ai corectat {0} greșeli mai vechi.', [run.fixed])) : ''}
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
            <b>{t('Cuvinte de legătură folosite în conversație:')}</b>{' '}
            {run.linkUsed.size
              ? [...run.linkUsed].map((w) => (
                  <span key={w}>
                    <mark>{w}</mark>{' '}
                  </span>
                ))
              : t('niciunul încă. Data viitoare încearcă „because” sau „however”.')}
          </p>
        )}
      </div>
      {run.errs.length > 0 && (
        <div className="card">
          <h2 style={{ fontSize: 22 }}>{t('Unde ai greșit azi și de ce')}</h2>
          {run.errs.map((e, k) => (
            <ErrCard key={k} m={{ ...e, sec: '', n: 1 }} />
          ))}
          <p className="note">{t('Le găsești și mai târziu în „Evoluția mea”, ca să le repeți.')}</p>
        </div>
      )}
      {run.ws.length > 0 && (
        <div className="card">
          <h2 style={{ fontSize: 22 }}>{t('Cuvintele tale noi')}</h2>
          <table>
            <tbody>
              {run.ws.map(([e, r]) => (
                <tr key={e}>
                  <td>
                    <b>{e}</b>
                  </td>
                  <td>{r}</td>
                  <td>
                    <button className="ghost tiny" aria-label={t('Ascultă')} onClick={() => say(e)}>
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
        <button className="go" onClick={() => nav(lessonById(nx) ? `/lectie/${nx}` : `/lectii/${nx}`)}>{tx('Următoarea: {0}', [topic(nx)?.title])}</button>
        <button onClick={() => nav('/evolutie')}>{t('Evoluția mea')}</button>
        <button className="ghost" onClick={() => nav('/')}>{t('Înapoi la plan')}</button>
      </div>
    </>
  )
}
