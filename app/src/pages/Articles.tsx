import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { content, diffOf } from '../content'
import type { Article } from '../content/types'
import { getS, update, useApp } from '../state/store'
import { addMist, addXP, botName, checkBadges, srsAdd, lifeForScore, loseLife } from '../state/logic'
import { ErrCard, FixList, Loading, MicButton, Options, Quota, usePaint } from '../ui/common'
import { dshort, pct, pick, SC, today } from '../lib/util'
import { hush, say } from '../lib/speech'
import { confetti } from '../lib/fx'
import { ai, aiErrorMsg } from '../ai'
import { t, tx } from '../lib/i18n'

/** Subiectele de articole pe interese. Aceeași listă e și pe server (supabase/functions/ai/index.ts): schimbă-le împreună. */
export const ART_BY: Record<string, string[]> = {
  'IT și programare': ['Inteligență artificială', 'Securitate online', 'Programare', 'Telefoane și gadgeturi', 'Internet și rețele sociale', 'Cloud și date', 'Roboți', 'Cariere în IT'],
  'Jocuri video': ['Jocuri video', 'Cum se face un joc', 'eSport și turnee'],
  Sport: ['Fotbal', 'Alergare și sănătate', 'Jocurile Olimpice'],
  Muzică: ['Instrumente muzicale', 'Cum se face o melodie', 'Festivaluri de muzică'],
  'Filme și seriale': ['Cum se face un film', 'Seriale și streaming', 'Efecte speciale'],
  Călătorii: ['Călătorii cu buget mic', 'Orașe din Europa', 'Obiceiuri din alte țări'],
  Mâncare: ['Mâncăruri din alte țări', 'Gătit sănătos', 'Cafea și ceai'],
  Modă: ['Istoria modei', 'Modă sustenabilă', 'Stil personal'],
  Știință: ['Spațiul și planetele', 'Corpul uman', 'Clima și natura'],
  'Afaceri și bani': ['Cum economisești bani', 'Cum pornești o afacere', 'Interviul de angajare'],
}
export const ART_T = Object.values(ART_BY).flat()
/** Subiectele pentru interesele tale (toate, dacă n-ai ales niciun interes). */
export const myTopics = (interests: string[]) => {
  const mine = interests.filter((i) => ART_BY[i])
  return (mine.length ? mine : Object.keys(ART_BY)).map((i) => [i, ART_BY[i]] as const)
}

export function Articles() {
  usePaint(SC.Citire)
  const nav = useNavigate()
  const { S } = useApp()
  const hist = S.articles.slice().reverse()
  const on = ai().available()
  const fb = content().fallbackArticle
  return (
    <>
      <header className="phead">
        <h1 className="mega sm">{t('Articole')}</h1>
        <p className="lead">{t('Citește despre ce îți place, pe nivelul tău, apoi răspunde la întrebări.')}</p>
      </header>
      <div className="card">
        <span className="tag">{tx('Articol nou · nivel {0}', [S.level])}</span>
        <h2 className="htitle">{t('Despre ce vrei să citești azi?')}</h2>
        <p className="sub">{t('Subiectele vin din interesele tale (')}{S.interests.length ? S.interests.map((x) => t(x)).join(', ') : t('n-ai ales încă, așa că le vezi pe toate')}). {botName()}{' '}{t('îți scrie un articol nou, pe nivelul tău, cu cuvintele grele traduse, 5 întrebări de înțelegere cu explicații și o întrebare la care răspunzi cu cuvintele tale.')}</p>
        {on ? (
          <>
            {myTopics(S.interests).map(([i, ts]) => (
              <div key={i} className="artgroup">
                <b>{t(i)}</b>
                <div className="chips">
                  {ts.map((x) => (
                    <button key={x} className="chip" onClick={() => nav('/articole/nou?t=' + encodeURIComponent(x))}>
                      {t(x)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="chips">
              <button className="chip hot" onClick={() => nav('/articole/nou?t=' + encodeURIComponent(pick(myTopics(S.interests).flatMap(([, ts]) => ts))))}>{t('Surprinde-mă')}</button>
              <button className="chip" onClick={() => nav('/profil/interese')}>{t('Schimbă interesele')}</button>
            </div>
          </>
        ) : (
          <>
            <p className="sub">{t('Fără cont poți citi doar articolul de exersare.')}</p>
            <div className="row">
              <button className="go" onClick={() => nav('/articole/citeste', { state: { article: fb } })}>{t('Citește „{0}”', [fb.title])}</button>
            </div>
          </>
        )}
        {on && <Quota />}
        <p className="note">{t('Articolele sunt scrise pentru învățare: explică lucruri reale, dar nu sunt știri.')}</p>
      </div>
      <div className="card">
        <h3>{t('Articolele tale')}</h3>
        {hist.length ? (
          <table>
            <tbody>
              {hist.slice(0, 30).map((a, i) => (
                <tr key={i}>
                  <td>
                    <b>{a.title}</b>
                    <br />
                    <span className="note">
                      {a.topic} · {a.lv} · {dshort(a.d)}
                    </span>
                  </td>
                  <td>
                    <b>{a.p}%</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="sub">{t('Încă n-ai citit niciun articol. Primul te așteaptă mai sus.')}</p>
        )}
      </div>
    </>
  )
}

export function NewArticle() {
  usePaint(SC.Citire)
  const [sp] = useSearchParams()
  const tp = sp.get('t') || pick(myTopics(getS().interests).flatMap(([, ts]) => ts))
  const nav = useNavigate()
  const lv = getS().level!
  const [err, setErr] = useState<unknown>(null)
  const [p, setP] = useState(8)
  const [n, setN] = useState(0)
  const ran = useRef(-1)
  useEffect(() => {
    if (ran.current === n) return
    ran.current = n
    setErr(null)
    const t = setInterval(() => setP((x) => Math.min(94, x + 3)), 600)
    ai()
      .newArticle(lv, tp)
      .then((a) => nav('/articole/citeste', { replace: true, state: { article: a } }))
      .catch(setErr)
      .finally(() => clearInterval(t))
    return () => clearInterval(t)
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  if (err)
    return (
      <div className="card">
        <span className="tag">{t('Ceva n-a mers')}</span>
        <p className="mid" style={{ margin: 0 }}>
          {aiErrorMsg(err)}
        </p>
        <div className="row">
          <button className="go" onClick={() => setN(n + 1)}>{t('Încearcă din nou')}</button>
          <button onClick={() => nav('/articole')}>{t('Înapoi la articole')}</button>
        </div>
      </div>
    )
  return <Loading title={t('Un articol nou despre „{0}”', [tp])} sub={t('Nivel {0}. {1} scrie articolul și întrebările, durează câteva secunde.', [lv, botName()])} progress={p} />
}

function highlight(text: string, gl: [string, string][]): ReactNode[] {
  let parts: ReactNode[] = [text]
  gl.forEach(([w]) => {
    const re = new RegExp('\\b(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'i')
    let done = false
    parts = parts.flatMap((p) => {
      if (done || typeof p !== 'string') return [p]
      const m = p.match(re)
      if (!m || m.index === undefined) return [p]
      done = true
      return [p.slice(0, m.index), <mark key={w}>{m[1]}</mark>, p.slice(m.index + m[1].length)]
    })
  })
  return parts
}

type Err = { q: string; your: string; right: string; why: string }
export function ReadArticle() {
  usePaint(SC.Citire)
  const nav = useNavigate()
  const loc = useLocation()
  const a: Article = (loc.state as { article?: Article } | null)?.article || content().fallbackArticle
  const A = useRef({ score: [0, 0] as [number, number], errs: [] as Err[], start: Date.now(), answered: 0, open: null as number | null })
  const [fbs, setFbs] = useState<Record<number, ReactNode>>({})
  const [ans, setAns] = useState('')
  const [of, setOf] = useState<ReactNode>(null)
  const [sending, setSending] = useState(false)
  const [fin, setFin] = useState<null | { mins: number }>(null)
  const on = ai().available()
  useEffect(() => () => hush(), [])

  const finish = () => {
    hush()
    const mins = Math.max(1, (Date.now() - A.current.start) / 60000)
    addXP(40)
    update((S) => {
      a.gl.forEach(([e, r]) => {
        S.learned[e] = r
        srsAdd(e)
      })
      S.days[today()] = (S.days[today()] || 0) + mins
      S.sessions.push({ d: today(), id: 'article', title: a.title, mins: Math.round(mins), score: { Citire: A.current.score } })
      S.articles.push({ d: today(), title: a.title, topic: a.topic, lv: a.lv, p: pct(A.current.score) })
    })
    setTimeout(checkBadges, 600)
    if (pct(A.current.score) >= 70) setTimeout(confetti, 200)
    setFin({ mins })
    window.scrollTo(0, 0)
  }

  if (fin) {
    const P = pct(A.current.score)
    return (
      <>
        <div className="card">
          <span className="tag">{t('Articol terminat · {0} min', [Math.round(fin.mins)])}</span>
          <div className="big">{t('{0}% corect', [P])}</div>
          <p className="sub">{t('Ai răspuns la')}{' '}{A.current.answered}{' '}{t('din')}{' '}{a.qs.length}{' '}{t('întrebări')}{A.current.open != null ? t(' și ai primit {0}/10 la răspunsul liber', [A.current.open]) : ''}. Cele {a.gl.length}{' '}{t('cuvinte din text au intrat în vocabularul tău.')}</p>
        </div>
        {A.current.errs.length > 0 && (
          <div className="card">
            <h2 style={{ fontSize: 22 }}>{t('Unde ai greșit și de ce')}</h2>
            {A.current.errs.map((e, i) => (
              <ErrCard key={i} m={{ ...e, sec: 'Citire', n: 1 }} />
            ))}
          </div>
        )}
        <div className="row">
          <button className="go" onClick={() => nav('/articole')}>{t('Încă un articol')}</button>
          <button onClick={() => nav('/evolutie')}>{t('Evoluția mea')}</button>
          <button className="ghost" onClick={() => nav('/')}>{t('Înapoi la plan')}</button>
        </div>
      </>
    )
  }

  const sendOpen = async () => {
    const v = ans.trim()
    if (!v) return setOf(<p className="note">{t('Scrie mai întâi răspunsul.')}</p>)
    if (!on) return setOf(<p className="note">{t('Salvat. Fără cont nu îți pot corecta răspunsul acum.')}</p>)
    setSending(true)
    setOf(<p className="note">{t('{0} îți citește răspunsul…', [botName()])}</p>)
    try {
      const e = await ai().evalAnswer(a.lv, a.open, v, `It is an opinion question after a text about ${a.topic}.`)
      A.current.open = e.score
      lifeForScore(e.score)
      A.current.score[1]++
      if (e.score >= 6) A.current.score[0]++
      e.fixes.forEach((f) => {
        const x = { q: t('Răspuns liber: {0}', [a.open]), your: f.wrong, right: f.right, why: f.why }
        A.current.errs.push(x)
        addMist({ sec: 'Citire', ...x })
      })
      update(() => {})
      setOf(
        <div className={`fb ${e.score >= 6 ? 'ok' : 'no'}`}>
          <b>{e.score}/10.</b> {e.good}
          {e.fixes.length ? <FixList fx={e.fixes} /> : <p>{t('Nicio greșeală. Excelent!')}</p>}
          {e.tip && <p className="note">{e.tip}</p>}
          <div>{tx('Cum ar suna și mai bine: {0}', [<mark>{e.better}</mark>])}</div>
        </div>,
      )
    } catch (err) {
      setSending(false)
      setOf(<p className="note">{aiErrorMsg(err)}</p>)
    }
  }

  return (
    <>
      <div className="lhead">
        <button
          className="ghost"
          onClick={() => {
            hush()
            nav('/articole')
          }}
        >{t('← Articole')}</button>
        <span className="note" style={{ marginLeft: 'auto' }}>
          {a.lv} · {a.topic}
        </span>
      </div>
      <article className="card art">
        <span className="tag">{t('Citește')}</span>
        <h2 className="htitle">{a.title}</h2>
        {a.intro && <p className="sub">{a.intro}</p>}
        <div className="row" style={{ marginTop: 10 }}>
          <button className="say" onClick={() => say(a.title + '. ' + a.p.join(' '))}>{t('▶ Ascultă articolul')}</button>
          <button className="ghost" onClick={hush}>{t('Oprește')}</button>
        </div>
        {a.p.map((p, i) => (
          <p className="ap" key={i}>
            {highlight(p, a.gl)}
          </p>
        ))}
      </article>
      <div className="card">
        <h3>{t('Cuvinte din text')}</h3>
        <table>
          <tbody>
            {a.gl.map(([e, r]) => (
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
      <div className="card">
        <h3>{t('Ai înțeles? {0} întrebări', [a.qs.length])}</h3>
        {a.qs.map((q, i) => (
          <div className="aq" key={i}>
            <p className="eq">
              {i + 1}. {q[0]}
            </p>
            <Options
              options={[q[1], ...q[2]]}
              correct={q[1]}
              onDone={(ok, y) => {
                const R = A.current
                R.score[1]++
                if (ok) R.score[0]++
                R.answered++
                const why = q[3] || ''
                if (!ok) {
                  loseLife()
                  const e = { q: t('Articol „{0}”: {1}', [a.title, q[0]]), your: y, right: q[1], why }
                  R.errs.push(e)
                  addMist({ sec: 'Citire', ...e })
                  update(() => {})
                }
                setFbs((f) => ({
                  ...f,
                  [i]: (
                    <div className={`fb ${ok ? 'ok' : 'no'}`}>
                      <b>{ok ? t('Corect!') : t('Nu chiar.')}</b>{' '}
                      {ok ? (
                        ''
                      ) : (
                        <>{tx('Răspunsul bun: {0}.', [<mark>{q[1]}</mark>])}</>
                      )}
                      {why && (
                        <p className="why">
                          <b>{ok ? t('Unde scrie') : t('De ce?')}</b> {why}
                        </p>
                      )}
                    </div>
                  ),
                }))
              }}
            />
            <div className="aqf">{fbs[i]}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>{t('Spune-ți părerea')}</h3>
        <p className="mid" style={{ fontSize: 20 }}>
          {a.open}
        </p>
        <p className="sub">{t('Răspunde în engleză, în')}{' '}{diffOf(a.lv).minW}{t('+ cuvinte.')}{' '}{on ? t('{0} îți corectează răspunsul și îți explică greșelile.', [botName()]) : ''}
        </p>
        <textarea rows={4} placeholder="I think…" value={ans} onChange={(e) => setAns(e.target.value)} />
        <div className="row">
          <MicButton value={ans} onChange={setAns} />
          <button className="go" disabled={sending} onClick={sendOpen}>
            {on ? t('Trimite la corectat') : t('Gata')}
          </button>
        </div>
        <div>{of}</div>
      </div>
      <div className="row">
        <button className="go" onClick={finish}>{t('Termină articolul')}</button>
      </div>
    </>
  )
}
