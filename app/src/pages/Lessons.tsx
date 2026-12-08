import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { content, diffOf, lessonById, topic } from '../content'
import { ORDER, type Level } from '../content/types'
import { useApp } from '../state/store'
import { avail, isUnlocked, lastPct, levelProgress, levelRule, levelStat } from '../state/logic'
import { Ring, Stars, usePaint } from '../ui/common'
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
    missing = ts.some((x) => !avail(x.id))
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
            d = S.done[x.id],
            sn = S.stars[x.id] || 0
          return (
            <button
              key={x.id}
              className={`lcard tilt${lock || !ok ? ' locked' : ''}${d ? ' did' : ''}`}
              style={{ '--c': LVC[tab] } as React.CSSProperties}
              disabled={lock || !ok}
              onClick={() => nav(`/lectii/${x.id}`)}
            >
              <span className="num">{String(i + 1).padStart(2, '0')}</span>
              <b>{x.title}</b>
              <small>{x.grammar}</small>
              <Stars n={sn} />
              <span className="st">{lock ? 'blocată' : !ok ? 'în pregătire' : d ? lastPct(x.id) + '% ultima dată' : 'gata de început'}</span>
            </button>
          )
        })}
      </div>
      {missing && <p className="note">Lecțiile marcate „în pregătire” sunt scrise și verificate înainte de lansare. Apar aici imediat ce sunt gata.</p>}
    </>
  )
}

export function LessonIntro() {
  const { id = '' } = useParams()
  const tp = topic(id)
  usePaint(LVC[tp?.lv || 'A1'])
  const nav = useNavigate()
  const { S } = useApp()
  if (!tp) return <NotFound />
  const sn = S.stars[id] || 0
  const ready = !!lessonById(id)
  const locked = !isUnlocked(tp.lv)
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
        ) : (
          <p className="note">Lecția asta e încă în pregătire.</p>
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
