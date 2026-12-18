import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state/store'
import { lives, MAX_LIVES, onLife } from '../state/logic'
import { t, tx } from '../lib/i18n'
import { usePaint } from './common'

/** Viețile de acum; se actualizează singure când revine una. */
export function useLives() {
  useApp()
  const [, tick] = useState(0)
  useEffect(() => {
    const h = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(h)
  }, [])
  return lives()
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Viețile, ca inimi: pline câte ai, goale câte ai pierdut. */
export function Hearts({ n, fx = 0 }: { n: number; fx?: 1 | -1 | 0 }) {
  return (
    <span className="hearts" title={t('{0} din {1} vieți', [n, MAX_LIVES])} aria-label={t('{0} din {1} vieți', [n, MAX_LIVES])}>
      {Array.from({ length: MAX_LIVES }, (_, k) => (
        <i key={k} className={(k < n ? 'on' : '') + (fx === -1 && k === n ? ' lost' : fx === 1 && k === n - 1 ? ' won' : '')}>
          ♥
        </i>
      ))}
    </span>
  )
}

/** Inimile, mereu sus pe ecran, și „−1 viață” / „+1 viață” lângă locul în care ai răspuns. */
export function LifeBar() {
  const { n, nextAt } = useLives()
  const [fx, setFx] = useState<{ id: number; d: 1 | -1; x: number; y: number } | null>(null)
  const tap = useRef({ x: 0, y: 0, at: 0 })
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const down = (e: PointerEvent) => (tap.current = { x: e.clientX, y: e.clientY, at: Date.now() })
    window.addEventListener('pointerdown', down, true)
    let h: ReturnType<typeof setTimeout> | undefined
    const off = onLife((d) => {
      const p = tap.current,
        r = bar.current?.getBoundingClientRect()
      // ai apăsat chiar acum pe un răspuns: mesajul apare acolo; altfel (voce, notă la final) sub inimi
      const near = d === -1 && Date.now() - p.at < 1500
      const x = near ? p.x : r ? r.left + r.width / 2 : innerWidth / 2,
        y = near ? p.y - 16 : r ? r.bottom + 34 : 80
      setFx({ id: Date.now(), d, x: Math.min(innerWidth - 70, Math.max(70, x)), y: Math.max(60, y) })
      clearTimeout(h)
      h = setTimeout(() => setFx(null), 1800)
    })
    return () => {
      window.removeEventListener('pointerdown', down, true)
      clearTimeout(h)
      off()
    }
  }, [])
  return (
    <>
      <div className="lifebar" ref={bar}>
        <Hearts key={fx?.id ?? 0} n={n} fx={fx?.d} />
        {n < MAX_LIVES && <small>{t('+1 în {0}', [clock(nextAt - Date.now())])}</small>}
      </div>
      <div role="status">
        {fx && (
          <div key={fx.id} className={'lifepop ' + (fx.d === 1 ? 'won' : 'lost')} style={{ left: fx.x, top: fx.y }}>
            {fx.d === 1 ? t('+1 viață') : t('−1 viață')} ♥
          </div>
        )}
      </div>
    </>
  )
}

/** Activitățile care costă vieți nu pot începe la 0. Verificarea e doar la început: ce ai început, termini. */
export function LifeGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => lives().n > 0)
  return open ? <>{children}</> : <NoLives onReady={() => setOpen(true)} />
}

/** Fără vieți: aștepți să revină una sau recapitulezi. */
export function NoLives({ onReady }: { onReady: () => void }) {
  usePaint('var(--p1)')
  const nav = useNavigate()
  const { n, nextAt } = useLives()
  return (
    <div className="card nolives">
      <span className="tag">{t('Vieți')}</span>
      <div>
        <Hearts n={n} />
      </div>
      {n ? (
        <>
          <div className="big">{t('Ai din nou')} {n === 1 ? t('o viață') : t('{0} vieți', [n])}!</div>
          <div className="row">
            <button className="go" onClick={onReady}>
              {t('Continuă')}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="big">{t('Ai rămas fără vieți')}</div>
          <p className="sub">{tx('Un răspuns greșit costă o viață, iar o viață revine după o oră. Următoarea vine în {0}.', [<b>{clock(nextAt - Date.now())}</b>])}</p>
          <p className="sub">{t('Până atunci poți recapitula cuvintele sau repeta greșelile, care nu costă vieți.')}</p>
          <div className="row">
            <button className="go" onClick={() => nav('/exerseaza')}>
              {t('Recapitulează')}
            </button>
            <button className="glassbtn" onClick={() => nav('/')}>
              {t('Acasă')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
