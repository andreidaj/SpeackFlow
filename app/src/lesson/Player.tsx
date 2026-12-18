import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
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
  const l = lessonById(id)
  if (!l) return <NotFound />
  if (!isUnlocked(l.lv)) return <Navigate to={'/lectii/' + id} replace />
  return <Player key={id} build={() => buildLesson(l)} />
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
        <button className="ghost" aria-label={t('Ieși din lecție')} onClick={() => nav('/')}>
          ✕
        </button>
        <div className="bar">
          <i style={{ width: (i / run.steps.length) * 100 + '%' }} />
        </div>
      </div>
      <div className="sec">
        {t(s.sec)}
        {s.rec ? t(' · recapitulare') : ''} · {run.title}
      </div>
      <div className="card" key={i}>
        <Comp run={run} step={s} l={l} D={D} mark={(ok, info) => {
            mark(run, s, ok, info)
            if (!ok && lessonRun) loseLife()
          }} next={next} />
      </div>
    </>
  )
}

function Summary({ run, res }: { run: Run; res: Result }) {
  const nav = useNavigate()
  const S = getS()
  const { up, rv, star, old, earned, wrong, life, mins, prevPct: pp } = res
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
            <Stars n={earned} />
            <span>
              {earned === 3
                ? t('Nicio greșeală: 3 stele!')
                : earned === 2
                  ? wrong === 1
                    ? t('O greșeală: 2 stele. Fără nicio greșeală iei 3 stele.')
                    : t(wrong < 20 ? '{0} greșeli: 2 stele. Fără nicio greșeală iei 3 stele.' : '{0} de greșeli: 2 stele. Fără nicio greșeală iei 3 stele.', [wrong])
                  : t('Mai mult de jumătate greșite: o stea. Refă lecția ca să câștigi mai multe.')}
              {old > earned && ' ' + t('Rămâi cu cele {0} stele câștigate înainte.', [star])}
            </span>
          </div>
        )}
        {!rv && life && <p className="lifenote">{t('♥ Două lecții la rând: ai primit o viață!')}</p>}
        {!rv && !life && S.lessonRow?.n === 1 && lives().n < MAX_LIVES && <p className="lifenote">{t('♥ Încă o lecție terminată azi și primești o viață.')}</p>}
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
