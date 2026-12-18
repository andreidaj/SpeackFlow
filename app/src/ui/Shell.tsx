import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ready, useApp } from '../state/store'
import { today } from '../lib/util'
import { Evo, Icon } from './common'
import { Toasts } from './toast'
import { Scene } from './Scene'
import { LifeBar } from './Lives'
import { t, tx } from '../lib/i18n'

export const MENU: [string, string, string][] = [
  ['acasa', 'Acasă', '/'],
  ['lectii', 'Lecții', '/lectii'],
  ['vorbeste', 'Vorbește', '/vorbeste'],
  ['exerseaza', 'Exersează', '/exerseaza'],
  ['articole', 'Articole', '/articole'],
  ['evolutie', 'Evoluție', '/evolutie'],
  ['clasament', 'Clasament', '/clasament'],
  ['profil', 'Profil', '/profil'],
]
const MORE = ['articole', 'evolutie', 'clasament', 'profil']

/** Pagina din meniu care e activă; gol = mod concentrat (lecție, exercițiu), fără bara de jos. */
function navKey(path: string) {
  const m = MENU.find((x) => x[2] === path)
  return m ? m[0] : ''
}

export function Shell({ children }: { children: ReactNode }) {
  const { S, account } = useApp()
  const loc = useLocation()
  const nav = useNavigate()
  const [sheet, setSheet] = useState(false)
  const on = ready()
  const k = navKey(loc.pathname)

  useEffect(() => {
    document.body.classList.toggle('authed', on)
    document.body.classList.toggle('focus', on && !k)
  }, [on, k])
  useEffect(() => {
    window.scrollTo(0, 0)
    setSheet(false)
  }, [loc.pathname])

  const ini = ((account.name || 'T').trim()[0] || 'T').toUpperCase()
  const tm = Math.round(S.days[today()] || 0)
  const go = (p: string) => nav(p)

  return (
    <>
      <Scene />
      <div className="shell">
        <aside className="side">
          <div className="logo">
            <i>SF</i>SpeakFlow
          </div>
          <nav id="sidenav">
            {MENU.map(([key, lbl, p]) => (
              <button key={key} className={k === key ? 'on' : ''} onClick={() => go(p)}>
                <Icon k={key} />
                <span>{t(lbl)}</span>
              </button>
            ))}
          </nav>
          <div id="sidestats">
            {on && (
              <>
                <div className="goalline">
                  <span>{t('Azi')}</span>
                  <b>{tx('{0} / {1} min', [tm, S.mins])}</b>
                </div>
                <div className="bar">
                  <i style={{ width: Math.min(100, (tm / (S.mins || 10)) * 100) + '%' }} />
                </div>
              </>
            )}
          </div>
          <div id="sideuser">
            {account.mode && (
              <>
                <span className="av">{ini}</span>
                <span className="un">
                  <b>{account.mode === 'cloud' ? account.name || t('Contul tău') : t('Fără cont')}</b>
                  <small>
                    <Evo small />
                    {account.mode === 'cloud' ? t('salvat în cont') : t('doar pe acest dispozitiv')}
                  </small>
                </span>
              </>
            )}
          </div>
        </aside>
        <div className="pagecol">
          {on && <LifeBar />}
          <main id="app" className="enter" key={loc.pathname}>
            {children}
          </main>
        </div>
        <Toasts />
        <div id="sheet" hidden={!sheet} onClick={(e) => (e.target as HTMLElement).id === 'sheet' && setSheet(false)}>
          <div className="sheetin glass">
            {MENU.filter((m) => MORE.includes(m[0])).map(([key, lbl, p]) => (
              <button key={key} onClick={() => go(p)}>
                <Icon k={key} s={24} />
                <span>{t(lbl)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <nav className="tabbar" id="tabbar">
        {MENU.slice(0, 4).map(([key, lbl, p]) => (
          <button key={key} className={k === key ? 'on' : ''} onClick={() => go(p)}>
            <Icon k={key} />
            <span>{t(lbl)}</span>
          </button>
        ))}
        <button id="more" className={MORE.includes(k) ? 'on' : ''} onClick={() => setSheet(true)}>
          <Icon k="mai" />
          <span>{t('Mai mult')}</span>
        </button>
      </nav>
    </>
  )
}
