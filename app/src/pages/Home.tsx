import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { lessonById, topic } from '../content'
import { ORDER } from '../content/types'
import { update, useApp } from '../state/store'
import { addXP, challengeToday, checkBadges, levelProgress, levelStat, loseLife, nextLesson, openMistakes, srsDue, streak } from '../state/logic'
import { useLives } from '../ui/Lives'
import { Cube, Evo, Icon, Options, Ring, Stars, usePaint } from '../ui/common'
import { LVC, today } from '../lib/util'
import { t as tr, tx } from '../lib/i18n'

function ChallengeCard() {
  const { S } = useApp()
  const c = challengeToday()
  const done = S.chal[today()]
  const { n: lifeN } = useLives()
  const [answered, setAnswered] = useState(false)
  return (
    <div className="glass chal tilt">
      <span className="tag">{tr('Provocarea zilei · {0}', [c.kind])}</span>
      <p className="mid" style={{ margin: '4px 0 0' }}>
        {c.question}
      </p>
      {done && !answered ? (
        <div className={`fb ${done.ok ? 'ok' : 'no'}`}>
          <b>{done.ok ? tr('Corect!') : tr('Răspunsul bun: ') + c.answer}</b>
          <p className="why">{c.why}</p>
          <p className="note">{tr('Revino mâine pentru o provocare nouă.')}</p>
        </div>
      ) : !lifeN && !answered ? (
        <p className="note">{tr('Ai rămas fără vieți. Răspunzi la provocare când revine una.')}</p>
      ) : (
        <Options
          options={c.options}
          correct={c.answer}
          onDone={(ok) => {
            setAnswered(true)
            addXP(ok ? 20 : 5)
            if (!ok) loseLife()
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
    first = (account.name || '').trim().split(' ')[0]

  return (
    <>
      <p className="sync" hidden={!syncMsg}>
        {syncMsg}
      </p>
      <section className="hero glass">
        <div className="hcopy">
          <span className="tag">{tx('{0} · nivel {1}', [first ? tr('Salut, {0}!', [first]) : tr('Salut!'), lv])}</span>
          <h1 className="mega">
            {tm >= t ? (
              <>{tr('Obiectivul de azi e')}{' '}<span className="grad">{tr('atins!')}</span>
              </>
            ) : (
              <>{tx('Gata de {0} de engleză?', [<span className="grad">{tr('{0} minute', [10])}</span>])}</>
            )}
          </h1>
          <p className="lead">{tx('Lecția de azi: {0} · {1} {2}', [<b>{tp.title}</b>, c ? c.gram.name : tp.grammar, <Stars n={S.stars[id] || 0} />])}</p>
          <div className="row">
            <button className="go big3d" onClick={() => nav(c ? `/lectie/${id}` : `/lectii/${id}`)}>{tr('▶ Începe lecția')}</button>
            {due > 0 && (
              <button className="glassbtn" onClick={() => nav('/exerseaza/recapitulare')}>{tr('Recapitulare · {0} cuvinte', [due])}</button>
            )}
          </div>
        </div>
        <Cube />
      </section>
      <div className="stats3">
        <div className="glass stat tilt">
          <Ring p={(tm / t) * 100} c="var(--p4)" big={tm} small={tr('din {0} min', [t])} />
          <div>
            <b>{tr('Obiectivul zilei')}</b>
            <span>{tm >= t ? tr('Atins. Bravo!') : tr('Mai ai {0} minute', [t - tm])}</span>
          </div>
        </div>
        <div className="glass stat tilt">
          <div className="flame">
            <b>{streak()}</b>
          </div>
          <div>
            <b>{tr('Zile la rând')}</b>
            <Evo />
          </div>
        </div>
        <div className="glass stat tilt">
          <Ring p={ni ? levelProgress(lv) : 100} c={LVC[lv]} big={lv} small={ni ? '→ ' + ni : 'max'} />
          <div>
            <b>{tr('Nivelul tău')}</b>
            <span>{ni ? tr('{0}/{1} lecții · {2} cu 100%', [st.done, st.avail, st.perfect]) : tr('Cel mai înalt nivel')}</span>
          </div>
        </div>
      </div>
      <ChallengeCard />
      <div className="tiles3">
        <button className="tile tilt" style={{ '--c': 'var(--p3)' } as React.CSSProperties} onClick={() => nav('/vorbeste')}>
          <Icon k="vorbeste" s={30} />
          <b>{tr('Vorbește')}</b>
          <span>{tr('60 de secunde, pronunție și scenarii reale')}</span>
        </button>
        <button className="tile tilt" style={{ '--c': 'var(--p5)' } as React.CSSProperties} onClick={() => nav('/exerseaza')}>
          <Icon k="exerseaza" s={30} />
          <b>{tr('Exersează')}</b>
          <span>{tr('{0} de recapitulat · {1} greșeli', [due, om.length])}</span>
        </button>
        <button className="tile tilt" style={{ '--c': 'var(--p2)' } as React.CSSProperties} onClick={() => nav('/articole')}>
          <Icon k="articole" s={30} />
          <b>{tr('Articole')}</b>
          <span>{tr('Un text nou despre ce îți place')}</span>
        </button>
      </div>
    </>
  )
}
