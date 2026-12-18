import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { content } from '../content'
import { update, useApp, getS } from '../state/store'
import { addMist, addXP, botName, checkBadges, lifeForScore, loseLife } from '../state/logic'
import { LifeGate } from '../ui/Lives'
import { FixList, Icon, MicButton, MicNote, Options, Quota, Ring, useQuota, usePaint, Feedback, type Fix } from '../ui/common'
import { LINK2, norm, pick, shuffle, tidy, today } from '../lib/util'
import { hush, MIC_MSG, micSupported, say, useDictation } from '../lib/speech'
import { confetti } from '../lib/fx'
import { ai, aiErrorMsg, refreshQuota, type ChatMsg } from '../ai'
import { NotFound } from './Lessons'
import { t as tr, tx } from '../lib/i18n'

const Back = ({ to = '/vorbeste', label = tr('← Vorbește') }: { to?: string; label?: string }) => {
  const nav = useNavigate()
  return (
    <div className="lhead">
      <button className="ghost" onClick={() => nav(to)}>
        {label}
      </button>
    </div>
  )
}
const C = (c: string) => ({ '--c': c }) as React.CSSProperties

export function SpeakHub() {
  usePaint('var(--p3)')
  const N = botName()
  const nav = useNavigate()
  const { S } = useApp()
  return (
    <>
      <header className="phead">
        <h1 className="mega sm">{tr('Vorbește')}</h1>
        <p className="lead">{tr('Aici lucrezi direct la blocaj: vorbești, primești corectări și înveți frazele care te scot din încurcătură.')}</p>
        <Quota both />
      </header>
      {(!micSupported || !window.isSecureContext) && (
        <div className="glass empty" style={{ marginBottom: 16 }}>
          <b>{tr('Microfonul nu merge aici.')}</b>
          <span>{tr('{0} Până atunci poți scrie răspunsurile.', [!micSupported ? MIC_MSG.unsupported : MIC_MSG.insecure])}</span>
        </div>
      )}
      <div className="tiles2">
        <button className="tile tilt big" style={C('var(--p2)')} onClick={() => nav('/vorbeste/conversatie')}>
          <Icon k="vorbeste" s={34} />
          <b>{tr('Conversație față în față')}</b>
          <span>{tr('Vorbești cu {0} ca la o cafea: îți răspunde cu voce, tu răspunzi la microfon, pe rând. Corectările le primești la final.', [N])}</span>
          <em>{tr('{0} conversații făcute · 2 pe zi', [S.talk || 0])}</em>
        </button>
        <button className="tile tilt big" style={C('var(--p3)')} onClick={() => nav('/vorbeste/60')}>
          <Icon k="vorbeste" s={34} />
          <b>{tr('Vorbește 60 de secunde')}</b>
          <span>{tr('Primești un subiect și vorbești un minut. {0} îți arată unde te-ai blocat și ce cuvinte de legătură ți-au lipsit.', [N])}</span>
          <em>{tr('{0} antrenamente făcute', [S.speak || 0])}</em>
        </button>
        <button className="tile tilt big" style={C('var(--p1)')} onClick={() => nav('/vorbeste/scenarii')}>
          <Icon k="clasament" s={34} />
          <b>{tr('Scenarii din viața reală')}</b>
          <span>{tr('Interviu, restaurant, aeroport, suport tehnic… joci rolul tău cu {0}.', [N])}</span>
          <em>{tr('{0} scenarii terminate', [S.scen || 0])}</em>
        </button>
        <button className="tile tilt big" style={C('var(--p4)')} onClick={() => nav('/vorbeste/fraze')}>
          <Icon k="exerseaza" s={34} />
          <b>{tr('Fraze de salvare')}</b>
          <span>{tr('Expresii care îți câștigă timp când te blochezi: „Let me think…”, „What I mean is…”.')}</span>
          <em>{tr('{0} din {1} stăpânite', [Object.keys(S.rescue).length, content().rescue.length])}</em>
        </button>
        <button className="tile tilt big" style={C('var(--p6)')} onClick={() => nav('/vorbeste/pronuntie')}>
          <Icon k="vorbeste" s={34} />
          <b>{tr('Pronunție')}</b>
          <span>{tr('Spui o propoziție la microfon și vezi exact ce cuvinte n-au fost înțelese.')}</span>
          <em>{tr('{0} propoziții perfecte', [S.pron || 0])}</em>
        </button>
      </div>
    </>
  )
}

/* ---------- Vorbește 60 de secunde ---------- */
export function Speak60() {
  usePaint('var(--p3)')
  const [n, setN] = useState(0)
  return <Speak60Inner key={n} other={() => setN(n + 1)} />
}
function Speak60Inner({ other }: { other: () => void }) {
  const S = getS()
  const tp = useMemo(() => {
    const T = content().speakTopics
    return pick([...T.generic, ...S.interests.flatMap((i) => T[i] || [])])
  }, [S.interests])
  const d = useDictation()
  const [txt, setTxt] = useState('')
  const [left, setLeft] = useState(60)
  const [phase, setPhase] = useState<'idle' | 'run' | 'done'>('idle')
  const [res, setRes] = useState<ReactNode>(null)
  const [aiRes, setAiRes] = useState<ReactNode>(null)
  const txtRef = useRef('')
  txtRef.current = txt
  const leftRef = useRef(60)
  leftRef.current = left

  useEffect(() => {
    if (phase !== 'run') return
    const t = setInterval(() => setLeft((x) => x - 1), 1000)
    return () => clearInterval(t)
  }, [phase])
  useEffect(() => {
    if (phase === 'run' && left <= 0) finish()
  }, [left]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    if (phase === 'run') return finish()
    setPhase('run')
    if (d.supported) {
      const base = txt
      d.start((t) => setTxt((base + ' ' + t).trim()))
    }
  }
  async function finish() {
    if (phase === 'done') return
    setPhase('done')
    d.stop()
    await new Promise((r) => setTimeout(r, 300))
    const text = tidy(txtRef.current),
      secs = 60 - Math.max(0, leftRef.current)
    if (!text) {
      setRes(<p className="note">{tr('N-am prins niciun cuvânt. Mai încearcă o dată.')}</p>)
      setPhase('idle')
      setLeft(60)
      return
    }
    const w = text.split(/\s+/).length,
      wpm = Math.round((w / Math.max(10, secs)) * 60),
      low = ' ' + norm(text) + ' ',
      fill = ['um', 'uh', 'er', 'like', 'you know', 'so so'].reduce((a, f) => a + (low.split(' ' + f + ' ').length - 1), 0),
      links = LINK2.filter((l) => low.includes(' ' + l + ' '))
    addXP(40)
    update((s) => {
      s.speak = (s.speak || 0) + 1
      s.days[today()] = (s.days[today()] || 0) + Math.max(1, secs / 60)
    })
    checkBadges()
    setRes(
      <>
        <div className="kpis mini">
          <div>
            <b>{w}</b>
            <span>{tr('cuvinte')}</span>
          </div>
          <div>
            <b>{wpm}</b>
            <span>{tr('cuvinte / minut')}</span>
          </div>
          <div>
            <b>{links.length}</b>
            <span>{tr('legături folosite')}</span>
          </div>
          <div>
            <b>{fill}</b>
            <span>{tr('„um / like”')}</span>
          </div>
        </div>
        <p className="sub">
          {wpm < 60 ? tr('Ritm lent, e normal la început. Folosește frazele de salvare ca să nu taci.') : wpm < 110 ? tr('Ritm bun pentru nivelul tău.') : tr('Ritm foarte bun!')}{' '}
          {links.length ? (
            <>{tx('Ai legat ideile cu: {0}.', [links.map((l) => (
                <mark key={l}>{l} </mark>
              ))])}</>
          ) : (
            tr('N-ai folosit niciun cuvânt de legătură. Încearcă „because”, „so”, „but”.')
          )}
        </p>
      </>,
    )
    if (!ai().available()) return
    setAiRes(<p className="note">{tr('{0} îți analizează răspunsul…', [botName()])}</p>)
    try {
      const j = await ai().analyzeSpeech(S.level!, tp, text, secs)
      j.fixes.forEach((f) => addMist({ sec: 'Conversație', q: tr('Vorbește 60 s: ') + tp, your: f.wrong, right: f.right, why: f.why }))
      update(() => {})
      setAiRes(
        <div className={`fb ${j.score >= 6 ? 'ok' : 'no'}`}>
          <b>{j.score}/10.</b> {j.summary}
          {j.fixes.length > 0 && <FixList fx={j.fixes} />}
          {j.links.length > 0 && (
            <p>
              <b>{tr('Legături care te-ar fi ajutat:')}</b>{' '}
              {j.links.map((l) => (
                <mark key={l}>{l} </mark>
              ))}
            </p>
          )}
          {j.phrases.length > 0 && (
            <>
              <p>
                <b>{tr('Fraze pentru data viitoare:')}</b>
              </p>
              <ul className="wl">
                {j.phrases.map((p) => (
                  <li key={p[0]}>
                    <b>{p[0]}</b> · {p[1]}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div>{tx('Variantă mai bună: {0}', [<mark>{j.better}</mark>])}</div>
        </div>,
      )
    } catch (e) {
      setAiRes(<p className="note">{aiErrorMsg(e)}</p>)
    }
  }

  return (
    <>
      <Back />
      <div className="card">
        <span className="tag">{tx('Vorbește 60 de secunde · nivel {0}', [S.level])}</span>
        <p className="mid" style={{ margin: '4px 0' }}>
          {tp}
        </p>
        <p className="sub">{tr('Începe cu:')}{' '}
          {['I think that…', 'In my opinion…', 'Let me think for a second…', 'The thing is…'].map((x) => (
            <mark key={x}>{x} </mark>
          ))}
        </p>
        <div className="spk">
          <Ring p={(left / 60) * 100} c="var(--p3)" big={left} small={tr('secunde')} />
          <div className="row" style={{ margin: 0 }}>
            <button className="go big3d" disabled={phase === 'done'} onClick={start}>
              {phase === 'run' ? tr('■ Oprește') : d.supported ? tr('● Începe să vorbești') : tr('▶ Pornește cronometrul')}
            </button>
            <button className="glassbtn" onClick={other}>{tr('Alt subiect')}</button>
          </div>
        </div>
        <MicNote d={d} />
        <textarea rows={5} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={d.supported ? tr('Aici apare ce spui…') : tr('Scrie ce ai spune, ca și cum ai vorbi…')} />
        <div className="row">
          <button className="go" disabled={phase !== 'run'} onClick={finish}>{tr('Gata, analizează')}</button>
        </div>
        <div>
          {res}
          <div>{aiRes}</div>
          {phase === 'done' && (
            <div className="row">
              <button className="go" onClick={other}>{tr('Încă un subiect')}</button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/* ---------- Conversație față în față ---------- */
const TALK_TURNS = 6
type TalkLine = { who: 'max' | 'me'; text: string }
export function Talk() {
  usePaint('var(--p2)')
  const [n, setN] = useState(0)
  return (
    <LifeGate key={n}>
      <TalkInner other={() => setN(n + 1)} />
    </LifeGate>
  )
}
function TalkInner({ other }: { other: () => void }) {
  const S = getS()
  const lv = S.level!
  const tp = useMemo(() => {
    const T = content().speakTopics
    return pick([...T.generic, ...S.interests.flatMap((i) => T[i] || [])])
  }, [S.interests])
  const d = useDictation()
  const on = ai().available()
  const q = useQuota()
  const N = botName()
  const [phase, setPhase] = useState<'intro' | 'think' | 'speak' | 'listen' | 'wait' | 'score' | 'end'>('intro')
  const [lines, setLines] = useState<TalkLine[]>([])
  const [live, setLive] = useState('')
  const [typed, setTyped] = useState('')
  const [showText, setShowText] = useState(lv === 'A1' || lv === 'A2')
  const [err, setErr] = useState('')
  const [report, setReport] = useState<ReactNode>(null)
  const hist = useRef<ChatMsg[]>([])
  const fixes = useRef<Fix[]>([])
  const alive = useRef(true)
  const closing = useRef(false)
  const liveRef = useRef('')
  liveRef.current = live
  const silence = useRef<ReturnType<typeof setTimeout>>(undefined)
  const t0 = useRef(0)
  const endRef = useRef<HTMLDivElement>(null)
  const turns = hist.current.filter((m) => m.role === 'user').length
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      clearTimeout(silence.current)
      hush()
    }
  }, [])
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [lines, live, phase])

  /** Max vorbește, apoi microfonul se deschide singur. */
  const maxSays = (text: string) => {
    setLines((l) => [...l, { who: 'max', text }])
    setPhase('speak')
    say(text, lv === 'A1' ? 0.85 : 0.95, () => alive.current && listen())
  }
  const listen = () => {
    if (!d.supported) return setPhase('wait')
    setLive('')
    setPhase('listen')
    let heard = ''
    d.start(
      (t) => {
        heard = t
        setLive(t)
        // după ~2 secunde de liniște considerăm că ai terminat de vorbit
        clearTimeout(silence.current)
        silence.current = setTimeout(() => d.stop(), 2200)
      },
      (fin) => {
        clearTimeout(silence.current)
        if (!alive.current || closing.current) return
        const t = (fin || heard).trim()
        if (t) reply(tidy(t))
        else setPhase('wait')
      },
    )
  }
  const askMax = async () => {
    setPhase('think')
    setErr('')
    try {
      const j = await ai().talkTurn(lv, tp, hist.current)
      if (!alive.current) return
      if (!hist.current.length) refreshQuota()
      hist.current.push({ role: 'assistant', content: j.reply })
      fixes.current.push(...j.fixes)
      maxSays(j.reply)
    } catch (e) {
      if (alive.current) {
        setErr(aiErrorMsg(e))
        setPhase('wait')
      }
    }
  }
  const reply = (t: string) => {
    liveRef.current = ''
    setLive('')
    setTyped('')
    setLines((l) => [...l, { who: 'me', text: t }])
    hist.current.push({ role: 'user', content: t })
    if (hist.current.filter((m) => m.role === 'user').length >= TALK_TURNS) finish()
    else askMax()
  }
  const start = () => {
    t0.current = Date.now()
    askMax()
  }
  async function finish() {
    if (closing.current) return
    closing.current = true
    // ce apucaseși să spui când ai apăsat „Termină” intră și el la corectare
    if (phase === 'listen' && liveRef.current.trim()) {
      const t = liveRef.current.trim()
      setLines((l) => [...l, { who: 'me', text: t }])
      hist.current.push({ role: 'user', content: t })
    }
    d.stop()
    hush()
    clearTimeout(silence.current)
    const last = hist.current[hist.current.length - 1]
    if (!last || last.role !== 'user') {
      // ai apăsat „Termină” când era rândul tău: ultima replică a lui Max nu are răspuns, o scoatem
      hist.current = hist.current.slice(0, -1)
    }
    if (!hist.current.some((m) => m.role === 'user')) return other()
    setPhase('score')
    const mins = Math.max(1, Math.round((Date.now() - t0.current) / 60000))
    addXP(50)
    update((s) => {
      s.talk = (s.talk || 0) + 1
      s.days[today()] = (s.days[today()] || 0) + mins
    })
    checkBadges()
    try {
      const j = await ai().talkScore(lv, tp, hist.current)
      if (!alive.current) return
      lifeForScore(j.score)
      j.fixes.forEach((f) => addMist({ sec: 'Conversație', q: tr('Conversație: ') + tp, your: f.wrong, right: f.right, why: f.why }))
      update(() => {})
      if (j.score >= 8) confetti()
      setReport(
        <div className={`fb ${j.score >= 6 ? 'ok' : 'no'}`}>
          <b>{j.score}/10.</b> {j.summary}
          {j.fixes.length > 0 && <FixList fx={j.fixes} />}
          {j.links.length > 0 && (
            <p>
              <b>{tr('Legături care te-ar fi ajutat:')}</b>{' '}
              {j.links.map((l) => (
                <mark key={l}>{l} </mark>
              ))}
            </p>
          )}
          {j.phrases.length > 0 && (
            <>
              <p>
                <b>{tr('Fraze pentru data viitoare:')}</b>
              </p>
              <ul className="wl">
                {j.phrases.map((p) => (
                  <li key={p[0]}>
                    <b>{p[0]}</b> · {p[1]}{' '}
                    <button className="ghost tiny" aria-label={tr('Ascultă')} onClick={() => say(p[0])}>
                      ▶
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {j.better && (
            <div>{tx('Un răspuns mai bun: {0}', [<mark>{j.better}</mark>])}</div>
          )}
        </div>,
      )
    } catch (e) {
      if (!alive.current) return
      const fx = fixes.current.slice(0, 4)
      setReport(
        <div className="fb no">{tx('Nu am putut face nota finală. {0}{1}', [aiErrorMsg(e), fx.length > 0 && <FixList fx={fx} />])}</div>,
      )
    }
    setPhase('end')
  }

  if (!on)
    return (
      <>
        <Back />
        <div className="glass empty">
          <b>{tr('Conversația are nevoie de cont.')}</b>
          <span>{tr('Intră în cont ca să vorbești cu {0}. Până atunci poți încerca „Vorbește 60 de secunde” sau „Pronunție”.', [N])}</span>
        </div>
      </>
    )

  const status =
    phase === 'think' ? tr('{0} se gândește…', [N]) : phase === 'speak' ? tr('{0} vorbește…', [N]) : phase === 'listen' ? tr('Te ascult… vorbește liniștit, trimit singur când faci o pauză.') : phase === 'wait' ? tr('E rândul tău.') : ''
  return (
    <>
      <Back />
      <div className="card talk">
        <span className="tag">{tr('Conversație față în față · nivel')}{' '}{lv}
          {phase !== 'intro' && phase !== 'end' && phase !== 'score' ? tr(' · replica {0} din {1}', [Math.min(turns + 1, TALK_TURNS), TALK_TURNS]) : ''}
        </span>
        <p className="mid" style={{ margin: '4px 0' }}>
          {tp}
        </p>
        {phase === 'intro' ? (
          <>
            <p className="sub">
              {N}{' '}{tr('îți pune o întrebare cu voce, tu îi răspunzi la microfon, apoi el îți răspunde și tot așa,')}{' '}{TALK_TURNS}{' '}{tr('replici. Nu te corectează în timpul conversației, ca să vorbești liber; corectările le primești la final.')}{!d.supported && tr(' Microfonul nu merge aici, așa că vei scrie răspunsurile.')}
            </p>
            <Quota talk />
            <div className="row">
              <button className="go big3d" disabled={!!q && (!q.talksLeft || !q.left)} onClick={start}>{tr('● Începe conversația')}</button>
              <button className="glassbtn" onClick={other}>{tr('Alt subiect')}</button>
            </div>
          </>
        ) : (
          <>
            <div className={`face ${phase}`}>
              <div className="avatar" aria-hidden>
                <span>{N.charAt(0).toUpperCase()}</span>
                <i />
                <i />
              </div>
              <div>
                <b>{N}</b>
                <span className="sub">{status}</span>
              </div>
              <label className="showtxt">{tx('{0} Arată textul', [<input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} />])}</label>
            </div>
            <div className="chat">
              {lines.map((l, i) => (
                <div key={i} className={'msg ' + (l.who === 'me' ? 'me' : '')}>
                  {l.who === 'max' ? (
                    <>
                      {showText || i < lines.length - 1 ? l.text : <span className="note">{tr('(ascultă)')}</span>}{' '}
                      <button className="ghost tiny" aria-label={tr('Ascultă din nou')} onClick={() => say(l.text, 0.8)}>
                        ▶
                      </button>
                    </>
                  ) : (
                    l.text
                  )}
                </div>
              ))}
              {phase === 'listen' && <div className="msg me live">{live || '…'}</div>}
              <div ref={endRef} />
            </div>
            {d.error && !d.on && <MicNote d={d} />}
            {err && <p className="note">{err}</p>}
            {(phase === 'listen' || phase === 'wait' || phase === 'speak') && (
              <div className="row">
                {phase === 'listen' && (
                  <button className="go big3d" onClick={() => d.stop()}>{tr('■ Am terminat')}</button>
                )}
                {phase === 'speak' && (
                  <button
                    className="glassbtn"
                    onClick={() => {
                      hush()
                      listen()
                    }}
                  >{tr('Sari, vreau să răspund')}</button>
                )}
                {phase === 'wait' && d.supported && !err && (
                  <button className="go big3d" onClick={listen}>{tr('● Vorbește')}</button>
                )}
                {phase === 'wait' && err && (
                  <button className="go" onClick={askMax}>{tr('Încearcă din nou')}</button>
                )}
                {turns >= 2 && (
                  <button className="glassbtn" onClick={finish}>{tr('Termină și vezi nota')}</button>
                )}
              </div>
            )}
            {phase === 'wait' && !err && (
              <div className="row">
                <input
                  type="text"
                  autoComplete="off"
                  placeholder={tr('sau scrie răspunsul în engleză…')}
                  style={{ flex: '1 1 220px' }}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && typed.trim() && reply(typed.trim())}
                />
                <button className="go" disabled={!typed.trim()} onClick={() => reply(typed.trim())}>{tr('Trimite')}</button>
              </div>
            )}
            {phase === 'score' && <p className="note">{tr('{0} îți pregătește nota și corectările…', [N])}</p>}
            {report}
            {phase === 'end' && (
              <div className="row">
                <button className="go" onClick={other}>{tr('Altă conversație')}</button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}

/* ---------- Fraze de salvare ---------- */
export function RescueList() {
  usePaint('var(--p4)')
  const nav = useNavigate()
  const { S } = useApp()
  const R = content().rescue
  const cats = [...new Set(R.map((r) => r.cat))]
  return (
    <>
      <Back />
      <header className="phead">
        <h1 className="mega sm">{tr('Fraze de salvare')}</h1>
        <p className="lead">{tr('Când te blochezi, nu tăcea: spune una dintre frazele astea și câștigi timp să te gândești.')}</p>
      </header>
      <div className="row" style={{ margin: '0 0 16px' }}>
        <button className="go" onClick={() => nav('/vorbeste/fraze/exersare')}>{tr('Exersează: ce spui când…?')}</button>
      </div>
      {cats.map((c) => (
        <div className="card" key={c}>
          <h3>{c}</h3>
          <table>
            <tbody>
              {R.filter((r) => r.cat === c).map((r) => (
                <tr key={r.en}>
                  <td>
                    <b>{r.en}</b>
                    <br />
                    <span className="note">
                      {r.ro} · {r.when}
                    </span>
                  </td>
                  <td>
                    {S.rescue[r.en] ? <span className="done">✓ </span> : null}
                    <button className="ghost tiny" aria-label={tr('Ascultă')} onClick={() => say(r.en)}>
                      ▶
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  )
}

export function RescueQuiz() {
  // fiecare rundă e o activitate nouă: la 0 vieți nu poți începe alta
  const [n, setN] = useState(0)
  return (
    <LifeGate key={n}>
      <RescueRound again={() => setN(n + 1)} />
    </LifeGate>
  )
}
function RescueRound({ again }: { again: () => void }) {
  usePaint('var(--p4)')
  const nav = useNavigate()
  const R = content().rescue
  const qs = useMemo(() => shuffle(R).slice(0, 8), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [ok, setOk] = useState(0)
  const [ans, setAns] = useState<boolean | null>(null)
  const doneRef = useRef(false)
  const end = i >= qs.length
  useEffect(() => {
    if (!end || doneRef.current) return
    doneRef.current = true
    addXP(ok * 5)
    update(() => {})
    checkBadges()
    if (ok >= 6) confetti()
  }, [end]) // eslint-disable-line react-hooks/exhaustive-deps
  if (end)
    return (
      <>
        <Back />
        <div className="card">
          <span className="tag">{tr('Gata')}</span>
          <div className="big">{tr('{0} din {1}', [ok, qs.length])}</div>
          <p className="sub">{tr('Frazele știute apar cu ✓ în listă. Folosește-le data viitoare când vorbești 60 de secunde.')}</p>
          <div className="row">
            <button
              className="go"
              onClick={again}
            >{tr('Încă o rundă')}</button>
            <button className="glassbtn" onClick={() => nav('/vorbeste/fraze')}>{tr('Vezi frazele')}</button>
          </div>
        </div>
      </>
    )
  const q = qs[i]
  return (
    <>
      <Back />
      <div className="lhead">
        <div className="bar">
          <i style={{ width: (i / qs.length) * 100 + '%' }} />
        </div>
      </div>
      <div className="card" key={i}>
        <span className="tag">{tr('Ce spui când…')}</span>
        <p className="mid">{q.when.toLowerCase()}?</p>
        <Options
          options={[q.en, ...shuffle(R.filter((r) => r.en !== q.en)).slice(0, 3).map((r) => r.en)]}
          correct={q.en}
          onDone={(good) => {
            if (good) update((s) => (s.rescue[q.en] = 1))
            else loseLife()
            say(q.en)
            setAns(good)
          }}
        />
        {ans !== null && (
          <Feedback
            ok={ans}
            onNext={() => {
              setOk(ok + (ans ? 1 : 0))
              setAns(null)
              setI(i + 1)
            }}
          >
            <mark>{q.en}</mark> = {q.ro}
          </Feedback>
        )}
      </div>
    </>
  )
}

/* ---------- Pronunție ---------- */
export function Pron() {
  usePaint('var(--p6)')
  const [n, setN] = useState(0)
  return <PronInner key={n} other={() => setN(n + 1)} />
}
function PronInner({ other }: { other: () => void }) {
  const S = getS()
  const sent = useMemo(() => {
    const own = Object.values(content().lessons)
      .filter((l) => l.lv === S.level)
      .flatMap((l) => l.sent.map((s) => s[1]))
    return pick([...content().pron[S.level!], ...own])
  }, [S.level])
  const d = useDictation()
  const [heard, setHeard] = useState<string | null>(null)
  const [okSet, setOkSet] = useState<Set<number> | null>(null)
  const [p, setP] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const compare = (h: string) => {
    const T = norm(sent).split(' ').filter(Boolean),
      H = norm(h).split(' ').filter(Boolean)
    const L = Array.from({ length: T.length + 1 }, () => Array(H.length + 1).fill(0))
    for (let i = T.length - 1; i >= 0; i--) for (let j = H.length - 1; j >= 0; j--) L[i][j] = T[i] === H[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
    const ok = new Set<number>()
    let i = 0,
      j = 0
    while (i < T.length && j < H.length) {
      if (T[i] === H[j]) {
        ok.add(i)
        i++
        j++
      } else if (L[i + 1][j] >= L[i][j + 1]) i++
      else j++
    }
    const pc = T.length ? Math.round((ok.size / T.length) * 100) : 0
    setHeard(h)
    setOkSet(ok)
    if (!h) return
    setP(pc)
    if (pc >= 90) {
      update((s) => (s.pron = (s.pron || 0) + 1))
      addXP(15)
      confetti()
    } else addXP(5)
    update(() => {})
    checkBadges()
  }

  let k = 0
  const words = sent.split(/\s+/)
  return (
    <>
      <Back />
      <div className="card">
        <span className="tag">{tx('Pronunție · nivel {0}', [S.level])}</span>
        <p className="big" style={{ fontSize: 'clamp(26px,5vw,38px)' }}>
          {okSet
            ? words.map((w, x) => {
                const n = norm(w)
                if (!n) return <span key={x}>{w} </span>
                const c = okSet.has(k) ? 'pw ok' : 'pw no'
                k++
                return (
                  <span key={x}>
                    <span className={c}>{w}</span>{' '}
                  </span>
                )
              })
            : sent}
        </p>
        <div className="row">
          <button className="say" onClick={() => say(sent, 0.75)}>{tr('▶ Ascultă rar')}</button>
          {d.supported && (
            <button
              className="go big3d"
              onClick={() => {
                if (d.on) return d.stop()
                let last = ''
                d.start(
                  (t) => (last = t),
                  (fin) => {
                    clearTimeout(timer.current)
                    compare(fin || last)
                  },
                )
                timer.current = setTimeout(() => d.stop(), 12000)
              }}
            >
              {d.on ? tr('■ Am terminat') : heard !== null ? tr('● Spune din nou') : tr('● Spune propoziția')}
            </button>
          )}
          <button className="glassbtn" onClick={other}>{tr('Altă propoziție')}</button>
        </div>
        {!d.supported && <p className="micnote err">{d.why || tr('Pronunția are nevoie de microfon. Merge în Chrome, Edge și Safari.')}</p>}
        {d.supported && <MicNote d={d} />}
        <p className="sub">{heard === null ? '' : heard ? tr('Am înțeles: „{0}”', [heard]) : tr('N-am auzit nimic. Verifică microfonul și mai încearcă.')}</p>
        {p !== null && heard && (
          <div className={`fb ${p >= 90 ? 'ok' : 'no'}`}>
            <b>{tr('{0}% din cuvinte recunoscute.', [p])}</b>{' '}
            {p >= 90 ? tr('Excelent, ai fost înțeles perfect!') : tr('Cuvintele roșii n-au fost recunoscute. Ascultă-le rar (▶), repetă-le de câteva ori, apoi spune toată propoziția din nou.')}
          </div>
        )}
      </div>
    </>
  )
}

/* ---------- Scenarii ---------- */
export function ScenList() {
  usePaint('var(--p1)')
  const nav = useNavigate()
  const { S } = useApp()
  const on = ai().available()
  const pref = S.interests.includes('IT și programare') ? ['interviu', 'helpdesk', 'echipa'] : []
  const list = [...content().scenarios].sort((a, b) => (pref.includes(b.id) ? 1 : 0) - (pref.includes(a.id) ? 1 : 0))
  return (
    <>
      <Back />
      <header className="phead">
        <h1 className="mega sm">{tr('Scenarii')}</h1>
        <p className="lead">
          {botName()}{' '}{tr('joacă un rol, tu pe al tău.')}{' '}{on ? tr('Primești corectări pe loc și o notă la final.') : tr('Scenariile au nevoie de cont: intră în cont ca să le joci.')}
        </p>
        <Quota />
      </header>
      <div className="lgrid">
        {list.map((s) => (
          <button key={s.id} className="lcard tilt" style={C('var(--p1)')} disabled={!on} onClick={() => nav('/vorbeste/scenarii/' + s.id)}>
            <b>{s.title}</b>
            <small>{s.desc}</small>
            <span className="st">{S.scenDone[s.id] ? `✓ ${S.scenDone[s.id]}/10` : tr('joacă')}</span>
          </button>
        ))}
      </div>
    </>
  )
}

type Line = { id: number; cls: '' | 'me' | 'tip'; node: ReactNode }
const MAXT = 6
export function ScenPlay() {
  usePaint('var(--p1)')
  const { id = '' } = useParams()
  const sc = content().scenarios.find((s) => s.id === id)
  const nav = useNavigate()
  const lv = getS().level!
  const [lines, setLines] = useState<Line[]>([])
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(true)
  const [turns, setTurns] = useState(0)
  const [end, setEnd] = useState<ReactNode>(null)
  const hist = useRef<ChatMsg[]>([])
  const n = useRef(0)
  const started = useRef(false)
  const endRef = useRef<HTMLDivElement>(null)
  const add = (cls: Line['cls'], node: ReactNode) => {
    const k = ++n.current
    setLines((l) => [...l, { id: k, cls, node }])
    return k
  }
  const replace = (k: number, node: ReactNode) => setLines((l) => l.map((x) => (x.id === k ? { ...x, node } : x)))
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [lines])

  const who = sc ? sc.role.split(' ').slice(1, 3).join(' ') : ''
  const callC = async () => {
    const th = add('', '…')
    try {
      const j = await ai().scenarioTurn(sc!.id, lv, hist.current)
      hist.current.push({ role: 'assistant', content: j.reply })
      replace(
        th,
        <>
          <b>{who}:</b> {j.reply}{' '}
          <button className="ghost tiny" aria-label={tr('Ascultă')} onClick={() => say(j.reply)}>
            ▶
          </button>
        </>,
      )
      say(j.reply)
      if (j.fixes.length || j.tip)
        add(
          'tip',
          <>
            {j.fixes.length > 0 && <FixList fx={j.fixes} />}
            {j.tip && <span className="note">{j.tip}</span>}
          </>,
        )
      j.fixes.forEach((f: Fix) => addMist({ sec: 'Conversație', q: tr('Scenariu: ') + sc!.title, your: f.wrong, right: f.right, why: f.why }))
      update(() => {})
    } catch (e) {
      replace(th, <span className="note">{aiErrorMsg(e)}</span>)
    }
  }
  useEffect(() => {
    if (!sc || started.current) return
    started.current = true
    callC().then(() => setBusy(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!sc) return <NotFound />

  const send = async () => {
    const t = v.trim()
    if (!t || busy) return
    setBusy(true)
    setV('')
    add('me', t)
    const nt = turns + 1
    setTurns(nt)
    hist.current.push({ role: 'user', content: t })
    if (nt >= MAXT) {
      setEnd(<p className="note">{tr('{0} îți pregătește nota…', [botName()])}</p>)
      try {
        const j = await ai().scenarioScore(sc.id, lv, hist.current)
        lifeForScore(j.score)
        update((s) => {
          s.scen = (s.scen || 0) + 1
          s.scenDone[sc.id] = Math.max(j.score, s.scenDone[sc.id] || 0)
          s.days[today()] = (s.days[today()] || 0) + 5
        })
        addXP(60)
        update(() => {})
        checkBadges()
        if (j.score >= 7) confetti()
        setEnd(
          <div className={`fb ${j.score >= 6 ? 'ok' : 'no'}`} style={{ width: '100%' }}>
            <b>{j.score}/10.</b> {j.summary}
            <ul className="wl">
              {sc.goals.map((g, i) => (
                <li key={g}>
                  {j.done[i] ? '✓' : '✗'} {g}
                </li>
              ))}
            </ul>
            {j.improve.length > 0 && (
              <>
                <p>
                  <b>{tr('Data viitoare:')}</b>
                </p>
                <ul className="wl">
                  {j.improve.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            <div className="row">
              <button className="go" onClick={() => nav('/vorbeste/scenarii')}>{tr('Alt scenariu')}</button>
            </div>
          </div>,
        )
      } catch (e) {
        setEnd(
          <>
            <p className="note">{tr('Nu am putut calcula nota acum. {0}', [aiErrorMsg(e)])}</p>
            <button className="go" onClick={() => nav('/vorbeste/scenarii')}>{tr('Înapoi la scenarii')}</button>
          </>,
        )
      }
      return
    }
    await callC()
    setBusy(false)
  }

  return (
    <>
      <div className="lhead">
        <button className="ghost" onClick={() => nav('/vorbeste/scenarii')}>{tr('← Scenarii')}</button>
        <div className="bar">
          <i style={{ width: (turns / MAXT) * 100 + '%' }} />
        </div>
      </div>
      <div className="card">
        <span className="tag">{sc.title}</span>
        <p className="sub">{sc.desc}</p>
        <ul className="goals">
          {sc.goals.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
        <div className="chat">
          {lines.map((l) => (
            <div key={l.id} className={'msg ' + l.cls}>
              {l.node}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="row">
          {end || (
            <>
              <input
                type="text"
                autoComplete="off"
                placeholder={tr('Răspunde în engleză…')}
                style={{ flex: '1 1 220px' }}
                value={v}
                onChange={(e) => setV(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
              />
              <MicButton value={v} onChange={setV} />
              <button className="go" disabled={busy} onClick={send}>{tr('Trimite')}</button>
            </>
          )}
        </div>
      </div>
    </>
  )
}
