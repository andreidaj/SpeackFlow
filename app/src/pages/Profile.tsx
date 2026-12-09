import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { content } from '../content'
import { ORDER } from '../content/types'
import { update, useApp } from '../state/store'
import { BadgeGrid, Evo, usePaint } from '../ui/common'
import { pct, tot } from '../lib/util'
import { deleteAccount, logout } from '../account'
import { isUnlocked } from '../state/logic'
import { getPalette, PALETTES, setPalette } from '../lib/theme'

export function Profile() {
  usePaint('var(--p6)')
  const nav = useNavigate()
  const { S, account } = useApp()
  const [pal, setPal] = useState(getPalette)
  const ss = S.sessions,
    t = ss.reduce<[number, number]>(
      (a, s) => {
        const x = tot(s.score)
        return [a[0] + x[0], a[1] + x[1]]
      },
      [0, 0],
    )
  const cloud = account.mode === 'cloud'
  const [del, setDel] = useState<'' | 'ask' | 'busy' | 'err'>('')
  return (
    <>
      <header className="phead">
        <h1 className="mega sm">Profil</h1>
      </header>
      <div className="glass prof tilt">
        <span className="av xl">{((account.name || 'T').trim()[0] || 'T').toUpperCase()}</span>
        <div>
          <b>{cloud ? account.name || 'Contul tău' : 'Fără cont'}</b>
          <span>
            <Evo />
            {cloud ? 'progres salvat în cont' : 'progres salvat doar pe acest dispozitiv'}
          </span>
        </div>
      </div>
      <div className="kpis">
        <div>
          <b>{ss.length}</b>
          <span>sesiuni</span>
        </div>
        <div>
          <b>{ss.length ? pct(t) + '%' : '–'}</b>
          <span>răspunsuri corecte</span>
        </div>
        <div>
          <b>{Object.keys(S.learned).length}</b>
          <span>cuvinte</span>
        </div>
        <div>
          <b>
            {Object.keys(S.badges).length}/{content().badges.length}
          </b>
          <span>insigne</span>
        </div>
      </div>
      <div className="glass setcard">
        <h3>Insignele tale</h3>
        <BadgeGrid />
      </div>
      <BotNameCard />
      <div className="glass setcard">
        <h3>Interesele tale</h3>
        <p className="sub">{S.interests.length ? S.interests.join(' · ') : 'Nu ai ales încă.'}</p>
        <div className="row">
          <button className="glassbtn" onClick={() => nav('/profil/interese')}>
            Schimbă interesele
          </button>
        </div>
      </div>
      <div className="glass setcard">
        <h3>Nivelul tău</h3>
        <p className="sub">Poți coborî oricând. Un nivel mai sus se deblochează când termini nivelul de dinainte (toate lecțiile sau mai mult de jumătate cu 100%), sau din testul de nivel.</p>
        <div className="chips">
          {ORDER.map((l) => (
            <button
              key={l}
              className={`chip${l === S.level ? ' sel' : ''}`}
              disabled={!isUnlocked(l)}
              title={isUnlocked(l) ? '' : 'Se deblochează când termini nivelul de dinainte'}
              onClick={() => update((s) => (s.level = l))}
            >
              {isUnlocked(l) ? '' : '🔒 '}
              {l} · {content().levels[l][0]}
            </button>
          ))}
          <button className="chip" onClick={() => nav('/profil/test')}>
            Refă testul de nivel
          </button>
        </div>
      </div>
      <div className="glass setcard">
        <h3>Timp pe zi</h3>
        <div className="chips">
          {[5, 10, 15, 20].map((m) => (
            <button key={m} className={`chip${m === S.mins ? ' sel' : ''}`} onClick={() => update((s) => (s.mins = m))}>
              {m} minute
            </button>
          ))}
        </div>
      </div>
      <div className="glass setcard">
        <h3>Culori</h3>
        <p className="sub">Alege tema care îți place. Se schimbă imediat.</p>
        <div className="palettes">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              className={`palette${p.id === pal ? ' sel' : ''}`}
              style={{ background: p.bg }}
              aria-pressed={p.id === pal}
              onClick={() => {
                setPalette(p.id)
                setPal(p.id)
              }}
            >
              <span className="dots">
                {p.dots.map((d) => (
                  <i key={d} style={{ background: d }} />
                ))}
              </span>
              <b>{p.name}</b>
              <small>{p.desc}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="glass setcard">
        <h3>Cont</h3>
        <p className="sub">{cloud ? 'Când ieși, progresul rămâne salvat în cont.' : 'Fără cont, progresul e doar în acest browser.'}</p>
        <div className="row">
          <button
            className="glassbtn danger"
            onClick={async () => {
              await logout()
              nav('/intra')
            }}
          >
            Ieși din cont
          </button>
        </div>
        {cloud && (
          <>
            <p className="sub">Poți șterge oricând contul și tot progresul salvat. Nu se mai poate recupera.</p>
            <div className="row">
              {del === 'ask' || del === 'busy' ? (
                <>
                  <button
                    className="glassbtn danger"
                    disabled={del === 'busy'}
                    onClick={async () => {
                      setDel('busy')
                      try {
                        await deleteAccount()
                        nav('/intra')
                      } catch {
                        setDel('err')
                      }
                    }}
                  >
                    Da, șterge definitiv
                  </button>
                  <button className="ghost" onClick={() => setDel('')}>
                    Renunță
                  </button>
                </>
              ) : (
                <button className="ghost danger" onClick={() => setDel('ask')}>
                  Șterge contul
                </button>
              )}
            </div>
            {del === 'err' && <p className="note">Nu am putut șterge contul acum. Încearcă din nou mai târziu.</p>}
          </>
        )}
      </div>
    </>
  )
}

/** Numele asistentului: apare peste tot în aplicație (implicit „Max”). */
function BotNameCard() {
  const { S } = useApp()
  const [v, setV] = useState(S.aiName || '')
  const [saved, setSaved] = useState(false)
  const clean = v.replace(/[^\p{L} -]/gu, '').slice(0, 24)
  const save = () => {
    update((s) => (s.aiName = clean.trim()))
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }
  return (
    <div className="glass setcard">
      <h3>Asistentul tău</h3>
      <p className="sub">Dă-i ce nume vrei. Așa îl vei vedea în lecții, în conversații și la corectări, și așa se va prezenta.</p>
      <div className="row">
        <input
          type="text"
          autoComplete="off"
          maxLength={24}
          placeholder="Max"
          style={{ flex: '1 1 200px' }}
          value={v}
          onChange={(e) => {
            setV(e.target.value)
            setSaved(false)
          }}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        <button className="go" onClick={save}>
          {saved ? '✓ Salvat' : 'Salvează'}
        </button>
      </div>
    </div>
  )
}
