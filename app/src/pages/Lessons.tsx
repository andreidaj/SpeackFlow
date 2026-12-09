import { useState } from 'react'
import { ai, aiErrorMsg, refreshQuota } from '../ai'
import { useNavigate, useParams } from 'react-router-dom'
import { content, diffOf, lessonById, topic } from '../content'
import { ORDER, type Level } from '../content/types'
import { getS, update, useApp } from '../state/store'
import { avail, botName, isUnlocked, lastPct, levelProgress, levelRule, levelStat, nextToCreate } from '../state/logic'
import { Loading, Ring, Stars, usePaint, useQuota } from '../ui/common'
import { LVC } from '../lib/util'
import { micSupported } from '../lib/speech'

let lastTab: Level | null = null

export function Lessons() {
  usePaint('var(--p2)')
  const nav = useNavigate()
  const { S } = useApp()
  const lv = S.level!
  const [tab, setTabState] = useState<Level>(lastTab || lv)
  const setTab = (l: Level) => {
    lastTab = l
    setTabState(l)
  }
  const st = levelStat(lv),
    ni = ORDER[ORDER.indexOf(lv) + 1],
    lock = !isUnlocked(tab),
    ts = content().topics.filter((x) => x.lv === tab),
    starsN = ts.reduce((a, x) => a + (S.stars[x.id] || 0), 0),
    missing = ts.some((x) => !avail(x.id)),
    on = ai().available(),
    nextId = nextToCreate(tab)
  const L = content().levels

  return (
    <>
      <header className="phead">
        <h1 className="mega sm">Lecții</h1>
        <p className="lead">48 de lecții pe 4 niveluri. Câștigă până la 3 stele la fiecare: refă lecția în modul greu pentru ★★ și ★★★.</p>
      </header>
      <div className="seg glass">
        {ORDER.map((l) => (
          <button key={l} className={l === tab ? 'on' : ''} style={{ '--c': LVC[l] } as React.CSSProperties} onClick={() => setTab(l)}>
            <b>{l}</b>
            <span>{L[l][0]}</span>
            {!isUnlocked(l) && <em>🔒 blocat</em>}
          </button>
        ))}
      </div>
      {tab === lv ? (
        <div className="glass lvinfo">
          <Ring p={ni ? levelProgress(lv) : 100} c={LVC[lv]} big={lv} small={ni ? '→ ' + ni : 'max'} />
          <div>
            <b>{ni ? (isUnlocked(ni) ? `${ni} e deja deblocat` : `Ca să deblochezi ${ni}: ${levelRule(lv)}`) : 'Ești la cel mai înalt nivel'}</b>
            <span>
              {st.done} lecții făcute · {st.done ? st.p + '% corect' : 'încă niciun scor'} · {starsN}/{ts.length * 3} stele
            </span>
            <details>
              <summary>Ce e mai greu la nivelul {lv}</summary>
              <ul className="wl">
                {diffOf(lv).list.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      ) : lock ? (
        <div className="glass lvinfo">
          <div>
            <b>
              Nivelul {tab} se deblochează când termini nivelul {ORDER[ORDER.indexOf(tab) - 1]}.
            </b>
            <span>
              Adică: termini toate lecțiile nivelului {ORDER[ORDER.indexOf(tab) - 1]} sau faci mai mult de jumătate dintre ele cu 100%. Până atunci poți vedea ce te așteaptă.
            </span>
          </div>
        </div>
      ) : null}
      <div className="lgrid">
        {ts.map((x, i) => {
          const ok = avail(x.id),
            make = on && !lock && x.id === nextId,
            d = S.done[x.id],
            sn = S.stars[x.id] || 0
          return (
            <button
              key={x.id}
              className={`lcard tilt${lock || (!ok && !make) ? ' locked' : ''}${d ? ' did' : ''}`}
              style={{ '--c': LVC[tab] } as React.CSSProperties}
              disabled={lock || (!ok && !make)}
              onClick={() => nav(`/lectii/${x.id}`)}
            >
              <span className="num">{String(i + 1).padStart(2, '0')}</span>
              <b>{x.title}</b>
              <small>{x.grammar}</small>
              <Stars n={sn} />
              <span className="st">{lock ? 'blocată' : make ? '✨ se creează pentru tine' : !ok ? (on ? 'după lecțiile de dinainte' : 'în pregătire') : d ? lastPct(x.id) + '% ultima dată' : 'gata de început'}</span>
            </button>
          )
        })}
      </div>
      {missing &&
        (on ? (
          <p className="note">
            Lecțiile noi le creează {botName()} doar pentru tine, pe rând, după ce o termini pe cea de dinainte: cu exemple din ce îți place și exerciții din greșelile tale. Poți crea cel mult 2 lecții noi pe zi.
          </p>
        ) : (
          <p className="note">Lecțiile marcate „în pregătire” apar când intri în cont: atunci asistentul le creează doar pentru tine.</p>
        ))}
    </>
  )
}

export function LessonIntro() {
  const { id = '' } = useParams()
  const tp = topic(id)
  usePaint(LVC[tp?.lv || 'A1'])
  const nav = useNavigate()
  const { S } = useApp()
  const q = useQuota()
  const [making, setMaking] = useState(false)
  const [prog, setProg] = useState(8)
  const [err, setErr] = useState('')
  if (!tp) return <NotFound />
  const create = async () => {
    setErr('')
    setMaking(true)
    setProg(8)
    const t = setInterval(() => setProg((x) => Math.min(94, x + 2)), 700)
    const st = getS()
    try {
      const l = await ai().newLesson({
        id,
        lv: tp.lv,
        title: tp.title,
        grammar: tp.grammar,
        interests: st.interests,
        // greșelile încă nereparate, cele mai recente primele
        mistakes: st.mist
          .filter((m) => !m.fixed && m.your && m.right)
          .slice(-8)
          .reverse()
          .map((m) => [m.your, m.right] as [string, string]),
        name: botName(),
      })
      update((s) => (s.myLessons = { ...(s.myLessons || {}), [id]: l }))
      refreshQuota()
      nav(`/lectie/${id}`)
    } catch (e) {
      setErr(aiErrorMsg(e))
      setMaking(false)
      refreshQuota()
    } finally {
      clearInterval(t)
    }
  }
  const sn = S.stars[id] || 0
  const ready = !!lessonById(id)
  const locked = !isUnlocked(tp.lv)
  const make = !ready && !locked && ai().available() && nextToCreate(tp.lv) === id
  if (making) return <Loading title={`${botName()} îți creează lecția „${tp.title}”`} sub="Cu exemple din ce îți place și exerciții din greșelile tale. Durează cam jumătate de minut." progress={prog} />
  return (
    <>
      <div className="lhead">
        <button className="ghost" onClick={() => nav('/lectii')}>
          ← Lecții
        </button>
      </div>
      <div className="card intro">
        <span className="tag">
          Nivel {tp.lv} · {tp.grammar}
        </span>
        <h2 className="mega sm">{tp.title}</h2>
        <Stars n={sn} />
        <div className="starlist">
          <div className={sn >= 1 ? 'got' : ''}>
            <b>★</b>
            <span>Termină lecția</span>
          </div>
          <div className={sn >= 2 ? 'got' : ''}>
            <b>★★</b>
            <span>Mod greu, cu cel puțin 70% corect</span>
          </div>
          <div className={sn >= 3 ? 'got' : ''}>
            <b>★★★</b>
            <span>Mod greu, cu cel puțin 90% corect{micSupported ? ' și răspunsuri cu vocea la conversație' : ''}</span>
          </div>
        </div>
        <p className="sub">Modul greu: mai multe variante, toate cuvintele scrise de tine, audio mai rapid și fără text, fără indicii și răspunsuri mai lungi.</p>
        {locked ? (
          <p className="note">🔒 Lecția e la nivelul {tp.lv}, care se deblochează când termini nivelul de dinainte.</p>
        ) : ready ? (
          <div className="row">
            <button className="go big3d" onClick={() => nav(`/lectie/${id}`)}>
              {S.done[id] ? 'Refă lecția' : 'Începe lecția'}
            </button>
            {sn >= 1 && (
              <button className="go hard" onClick={() => nav(`/lectie/${id}?greu=1`)}>
                Mod greu · {sn >= 2 ? 'pentru ★★★' : 'pentru ★★'}
              </button>
            )}
          </div>
        ) : make ? (
          <>
            <p className="sub">Lecția asta încă nu există: {botName()} o creează acum doar pentru tine, cu exemple din ce îți place și exerciții din greșelile tale.</p>
            <div className="row">
              <button className="go big3d" disabled={!!q && !q.lessonsLeft} onClick={create}>
                ✨ Creează lecția
              </button>
            </div>
            {q && <p className="quota">{q.lessonsLeft ? <>Mai poți crea <b>{q.lessonsLeft}</b> din {q.lessonLimit} lecții noi azi.</> : <>Ai creat azi cele {q.lessonLimit} lecții noi. Revino mâine.</>}</p>}
            {err && <p className="note">{err}</p>}
          </>
        ) : (
          <p className="note">{ai().available() ? 'Lecția se creează după ce le termini pe cele de dinainte.' : 'Lecția asta apare când intri în cont: asistentul o creează doar pentru tine.'}</p>
        )}
      </div>
    </>
  )
}

export function NotFound() {
  const nav = useNavigate()
  return (
    <div className="card">
      <span className="tag">Nu există</span>
      <p className="mid" style={{ margin: 0 }}>
        Pagina asta nu există.
      </p>
      <div className="row">
        <button className="go" onClick={() => nav('/')}>
          Înapoi Acasă
        </button>
      </div>
    </div>
  )
}
