import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { lessonById, topic } from '../content'
import { ORDER } from '../content/types'
import { update, useApp } from '../state/store'
import { addXP, challengeToday, checkBadges, levelProgress, levelStat, nextLesson, openMistakes, srsDue, streak } from '../state/logic'
import { Cube, Icon, Options, Ring, Stars, usePaint } from '../ui/common'
import { LVC, today, weekKey } from '../lib/util'

function ChallengeCard() {
  const { S } = useApp()
  const c = challengeToday()
  const done = S.chal[today()]
  const [answered, setAnswered] = useState(false)
  return (
    <div className="glass chal tilt">
      <span className="tag">Provocarea zilei · {c.kind}</span>
      <p className="mid" style={{ margin: '4px 0 0' }}>
        {c.question}
      </p>
      {done && !answered ? (
        <div className={`fb ${done.ok ? 'ok' : 'no'}`}>
          <b>{done.ok ? 'Corect! +20 XP' : 'Răspunsul bun: ' + c.answer}</b>
          <p className="why">{c.why}</p>
          <p className="note">Revino mâine pentru o provocare nouă.</p>
        </div>
      ) : (
        <Options
          options={c.options}
          correct={c.answer}
          onDone={(ok) => {
            setAnswered(true)
            addXP(ok ? 20 : 5)
            update((s) => (s.chal[today()] = { ok }))
            checkBadges()
            setTimeout(() => setAnswered(false), 900)
          }}
        />
      )}
    </div>
  )
}

export function Home() {
  usePaint('var(--p1)')
  const nav = useNavigate()
  const { S, account, syncMsg } = useApp()
  const id = useMemo(() => nextLesson(), [S.done]) // eslint-disable-line react-hooks/exhaustive-deps
  const tp = topic(id)!,
    c = lessonById(id),
    t = S.mins || 10,
    lv = S.level!,
    st = levelStat(lv),
    ni = ORDER[ORDER.indexOf(lv) + 1]
  const tm = Math.round(S.days[today()] || 0),
    due = srsDue().length,
    om = openMistakes(),
    first = (account.name || '').trim().split(' ')[0],
    wxp = S.xpw[weekKey()] || 0

  return (
    <>
      <p className="sync" hidden={!syncMsg}>
        {syncMsg}
      </p>
      <section className="hero glass">
        <div className="hcopy">
          <span className="tag">
            {first ? 'Salut, ' + first + '!' : 'Salut!'} · nivel {lv} · {S.xp || 0} XP
          </span>
          <h1 className="mega">
            {tm >= t ? (
              <>
                Obiectivul de azi e <span className="grad">atins!</span>
              </>
            ) : (
              <>
                Gata de <span className="grad">10 minute</span> de engleză?
              </>
            )}
          </h1>
          <p className="lead">
            Lecția de azi: <b>{tp.title}</b> · {c ? c.gram.name : tp.grammar} <Stars n={S.stars[id] || 0} />
          </p>
          <div className="row">
            <button className="go big3d" onClick={() => nav(c ? `/lectie/${id}` : `/lectii/${id}`)}>
              ▶ Începe lecția
            </button>
            {due > 0 && (
              <button className="glassbtn" onClick={() => nav('/exerseaza/recapitulare')}>
                Recapitulare · {due} cuvinte
              </button>
            )}
          </div>
        </div>
        <Cube />
      </section>
      <div className="stats3">
        <div className="glass stat tilt">
          <Ring p={(tm / t) * 100} c="var(--p4)" big={tm} small={'din ' + t + ' min'} />
          <div>
            <b>Obiectivul zilei</b>
            <span>{tm >= t ? 'Atins. Bravo!' : `Mai ai ${t - tm} minute`}</span>
          </div>
        </div>
        <div className="glass stat tilt">
          <div className="flame">
            <b>{streak()}</b>
          </div>
          <div>
            <b>Zile la rând</b>
            <span>{wxp} XP săptămâna asta</span>
          </div>
        </div>
        <div className="glass stat tilt">
          <Ring p={ni ? levelProgress(lv) : 100} c={LVC[lv]} big={lv} small={ni ? '→ ' + ni : 'max'} />
          <div>
            <b>Nivelul tău</b>
            <span>{ni ? `${Math.min(st.done, st.req)}/${st.req} lecții · ${st.done ? st.p + '%' : '–'}` : 'Cel mai înalt nivel'}</span>
          </div>
        </div>
      </div>
      <ChallengeCard />
      <div className="tiles3">
        <button className="tile tilt" style={{ '--c': 'var(--p3)' } as React.CSSProperties} onClick={() => nav('/vorbeste')}>
          <Icon k="vorbeste" s={30} />
          <b>Vorbește</b>
          <span>60 de secunde, pronunție și scenarii reale</span>
        </button>
        <button className="tile tilt" style={{ '--c': 'var(--p5)' } as React.CSSProperties} onClick={() => nav('/exerseaza')}>
          <Icon k="exerseaza" s={30} />
          <b>Exersează</b>
          <span>
            {due} de recapitulat · {om.length} greșeli
          </span>
        </button>
        <button className="tile tilt" style={{ '--c': 'var(--p2)' } as React.CSSProperties} onClick={() => nav('/articole')}>
          <Icon k="articole" s={30} />
          <b>Articole IT</b>
          <span>Un text nou și întrebări</span>
        </button>
      </div>
    </>
  )
}
