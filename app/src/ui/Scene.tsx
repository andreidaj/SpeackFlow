import { useEffect, useRef, type CSSProperties } from 'react'
import { RM } from '../lib/fx'

/**
 * Fundalul 3D: lumini colorate + obiecte care plutesc și se rotesc (cuburi, inele, sfere, capsule, plăcuțe cu litere).
 * Obiectele se mișcă puțin după cursor și la scroll (parallax), fiecare după „adâncimea” lui (--d).
 * Doar CSS, fără biblioteci: pe telefon sunt mai puține obiecte, iar cu „reduce motion” totul stă pe loc.
 */
type Obj = { k: 'cube' | 'gyro' | 'ball' | 'pill' | 'tile'; x: number; y: number; s: number; d: number; c: string; t?: string; extra?: boolean; dur?: number }
const OBJS: Obj[] = [
  { k: 'cube', x: 84, y: 14, s: 54, d: 26, c: 'var(--p1)', dur: 26 },
  { k: 'gyro', x: 6, y: 62, s: 120, d: 14, c: 'var(--p4)', dur: 30 },
  { k: 'ball', x: 70, y: 76, s: 46, d: 34, c: 'var(--p3)' },
  { k: 'tile', x: 13, y: 18, s: 62, d: 20, c: 'var(--p2)', t: 'Aa' },
  { k: 'pill', x: 52, y: 6, s: 70, d: 10, c: 'var(--p6)', dur: 20 },
  { k: 'cube', x: 30, y: 86, s: 36, d: 40, c: 'var(--p3)', dur: 18, extra: true },
  { k: 'ball', x: 92, y: 48, s: 26, d: 48, c: 'var(--p4)', extra: true },
  { k: 'gyro', x: 60, y: 40, s: 70, d: 6, c: 'var(--p2)', dur: 40, extra: true },
  { k: 'tile', x: 88, y: 86, s: 50, d: 24, c: 'var(--p5)', t: 'EN', extra: true },
  { k: 'ball', x: 40, y: 22, s: 18, d: 56, c: 'var(--p1)', extra: true },
  { k: 'pill', x: 22, y: 44, s: 46, d: 30, c: 'var(--p3)', dur: 24, extra: true },
]

function Shape({ o }: { o: Obj }) {
  switch (o.k) {
    case 'cube':
      return (
        <span className="o3-cube">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i key={i} />
          ))}
        </span>
      )
    case 'gyro':
      return (
        <span className="o3-gyro">
          <i />
          <i />
          <i />
        </span>
      )
    case 'pill':
      return <span className="o3-pill" />
    case 'tile':
      return <span className="o3-tile">{o.t}</span>
    default:
      return <span className="o3-ball" />
  }
}

export function Scene() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || RM) return
    let raf = 0,
      px = 0,
      py = 0
    const put = () => {
      raf = 0
      el.style.setProperty('--px', px.toFixed(3))
      el.style.setProperty('--py', py.toFixed(3))
      el.style.setProperty('--sy', String(Math.round(scrollY)))
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(put)
    }
    const mv = (e: PointerEvent) => {
      px = (e.clientX / innerWidth - 0.5) * 2
      py = (e.clientY / innerHeight - 0.5) * 2
      ask()
    }
    addEventListener('pointermove', mv, { passive: true })
    addEventListener('scroll', ask, { passive: true })
    return () => {
      removeEventListener('pointermove', mv)
      removeEventListener('scroll', ask)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <div className="bg" aria-hidden="true" ref={ref}>
      <i></i>
      <i></i>
      <i></i>
      <div className="o3">
        {OBJS.map((o, n) => (
          <span
            key={n}
            className={'o3-o' + (o.extra ? ' extra' : '')}
            style={{ left: o.x + '%', top: o.y + '%', '--s': o.s + 'px', '--d': o.d, '--c': o.c, '--dur': (o.dur ?? 14) + 's', '--del': -n * 1.7 + 's' } as CSSProperties}
          >
            <span className="o3-float">
              <Shape o={o} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
