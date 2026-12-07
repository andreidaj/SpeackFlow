import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { lessonById } from '../content'
import { useApp } from '../state/store'
import { nextLesson, openMistakes, streak } from '../state/logic'
import type { SessionRec } from '../state/types'
import { ErrCard, usePaint } from '../ui/common'
import { dkey, dshort, pct, PASS, SC, SECS, type Pair } from '../lib/util'

const sum = (list: SessionRec[]) =>
  list.reduce<Pair>(
    (a, s) => {
      Object.values(s.score || {}).forEach(([x, y]) => {
        a[0] += x
        a[1] += y
      })
      return a
    },
    [0, 0],
  )
const secOf = (list: SessionRec[], k: string) =>
  list.reduce<Pair>(
    (a, s) => {
      const v = (s.score || {})[k]
      if (v) {
        a[0] += v[0]
        a[1] += v[1]
      }
      return a
    },
    [0, 0],
  )

export function Progress() {
  usePaint('var(--p2)')
  const nav = useNavigate()
  const { S } = useApp()
  const [fl, setFl] = useState('Toate')
  const ss = S.sessions,
    om = openMistakes(),
    fixedN = S.mist.filter((m) => m.fixed).length,
    mins = S.mins || 10
  const last = ss.slice(-12),
    days = [...Array(7)].map((_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - 6 + i)
      return dkey(d)
    })
  const rows = SECS.map((k) => {
    const have = ss.filter((s) => s.score && s.score[k]),
      r = secOf(have.slice(-3), k),
      o = secOf(have.slice(0, -3), k),
      all = secOf(have, k)
    return { k, p: pct(all), has: all[1] > 0, tr: o[1] && r[1] ? pct(r) - pct(o) : null }
  })
  const weak = rows.filter((r) => r.has).sort((a, b) => a.p - b.p)[0]
  const topics: Record<string, number> = {}
  om.filter((m) => m.topic).forEach((m) => (topics[m.topic!] = (topics[m.topic!] || 0) + m.n))
  const tTop = Object.entries(topics).sort((a, b) => b[1] - a[1])[0]
  const wTop = om
    .filter((m) => m.t === 'word' || m.t === 'write')
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .map((m) => (m.item as string[])[0])
  const tips = [
    weak && weak.p < 85 ? (
      <>
        Partea cea mai slabă acum: <b>{weak.k}</b> ({weak.p}% corect).{' '}
        {weak.k === 'Citire' ? 'Citește câte un articol pe zi.' : mins < 15 ? 'Treci pe 15 minute pe zi ca să primești mai multe exerciții din ea.' : 'Fă „Repetă greșelile” la începutul fiecărei zile.'}
      </>
    ) : null,
    tTop ? (
      <>
        La gramatică greșești cel mai des la <b>{tTop[0]}</b>. Recitește regula din lecție, apoi apasă „Repetă greșelile”.
      </>
    ) : null,
    wTop.length ? (
      <>
        Cuvinte care încă îți scapă:{' '}
        {wTop.map((w) => (
          <mark key={w}>{w} </mark>
        ))}
        .
      </>
    ) : null,
  ].filter(Boolean)
  const shown = (fl === 'Toate' ? om : om.filter((m) => m.sec === fl)).slice().reverse()

  return (
    <>
      <header className="phead">
        <h1 className="mega sm">Evoluția mea</h1>
        <p className="lead">Cât de corect răspunzi, unde crești și unde mai ai de lucrat.</p>
      </header>
      {!ss.length && (
        <div className="card">
          <p className="mid" style={{ margin: 0 }}>
            Încă nu ai terminat nicio lecție.
          </p>
          <p className="sub">După prima lecție vezi aici cât de corect răspunzi, cum crești de la o zi la alta și fiecare greșeală, explicată.</p>
          <div className="row">
            <button className="go" onClick={() => nav('/lectie/' + nextLesson())}>
              Începe prima lecție
            </button>
          </div>
        </div>
      )}
      <div className="kpis">
        <div>
          <b>{ss.length}</b>
          <span>lecții și articole</span>
        </div>
        <div>
          <b>{ss.length ? pct(sum(ss)) + '%' : '–'}</b>
          <span>răspunsuri corecte</span>
        </div>
        <div>
          <b>{Object.keys(S.learned).length}</b>
          <span>cuvinte învățate</span>
        </div>
        <div>
          <b>{streak()}</b>
          <span>zile la rând</span>
        </div>
      </div>
      {ss.length > 0 && (
        <>
          <div className="card">
            <h3>Cât de corect răspunzi, lecție cu lecție</h3>
            <p className="note" style={{ margin: '4px 0 0' }}>
              Ultimele {last.length} lecții și articole. Linia punctată arată ținta de {PASS}%.
            </p>
            <div className="cols">
              {last.map((s, i) => {
                const p = pct(sum([s]))
                return (
                  <div className="col" title={s.title} key={i}>
                    <em>{p}%</em>
                    <i style={{ height: Math.max(3, p) + '%' }} className={p >= PASS ? 'hi' : ''} />
                    <span>{dshort(s.d)}</span>
                  </div>
                )
              })}
              <div className="goal" style={{ bottom: `calc(22px + (100% - 22px)*${PASS / 100})` }} />
            </div>
          </div>
          <div className="card">
            <h3>Pe ce parte stai bine și pe ce parte stai slab</h3>
            <div className="meters">
              {rows.map((r) => (
                <div className="mrow" key={r.k} style={{ '--c': SC[r.k] } as React.CSSProperties}>
                  <span>{r.k}</span>
                  <div className="bar">
                    <i style={{ width: (r.has ? r.p : 0) + '%' }} />
                  </div>
                  <span className="mv">
                    {r.has ? r.p + '%' : '–'}
                    {r.tr === null ? '' : r.tr > 0 ? <small className="up"> ↑{r.tr}</small> : r.tr < 0 ? <small className="dn"> ↓{-r.tr}</small> : ''}
                  </span>
                </div>
              ))}
            </div>
            <p className="note">Săgețile compară ultimele 3 lecții cu cele dinainte.</p>
          </div>
          <div className="card">
            <h3>Minute pe zi, ultima săptămână</h3>
            <div className="cols short">
              {days.map((k) => {
                const m = Math.round(S.days[k] || 0)
                return (
                  <div className="col" key={k}>
                    <em>{m || ''}</em>
                    <i style={{ height: Math.min(100, (m / Math.max(mins, 1)) * 100) + '%' }} className={m >= mins ? 'hi' : ''} />
                    <span>{dshort(k)}</span>
                  </div>
                )
              })}
            </div>
            <p className="note">Coloanele pline au atins obiectivul tău de {mins} minute.</p>
          </div>
        </>
      )}
      {tips.length > 0 && (
        <div className="card">
          <h3>Ce să exersezi acum</h3>
          <ul className="wl">
            {tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {S.mist.length > 0 && (
        <div className="card">
          <h3>Greșelile mele, explicate</h3>
          <p className="note" style={{ margin: '4px 0 0' }}>
            {om.length} de corectat · {fixedN} deja corectate. O greșeală dispare din listă când răspunzi corect la ea în „Repetă greșelile”.
          </p>
          <div className="row">
            {['Toate', ...SECS].map((k) => (
              <button key={k} className={`chip${k === fl ? ' sel' : ''}`} onClick={() => setFl(k)}>
                {k}
              </button>
            ))}
          </div>
          {om.some((m) => m.t !== 'conv' && m.lid && lessonById(m.lid)) && (
            <div className="row">
              <button className="go" onClick={() => nav('/exerseaza/greseli')}>
                Repetă greșelile
              </button>
            </div>
          )}
          {shown.length ? shown.slice(0, 40).map((m) => <ErrCard key={m.k} m={m} />) : <p className="sub">Nicio greșeală de corectat aici.</p>}
        </div>
      )}
    </>
  )
}
