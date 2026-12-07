const mq = (q: string) => {
  try {
    return matchMedia(q).matches
  } catch {
    return false
  }
}
export const RM = mq('(prefers-reduced-motion: reduce)')

/** Culoarea de accent a secțiunii curente. */
export const paint = (c: string) => document.documentElement.style.setProperty('--sc', c)

/** Cardurile cu clasa .tilt se înclină 3D sub cursor. */
export function installTilt() {
  if (RM || !mq('(hover:hover) and (pointer:fine)')) return
  let last: HTMLElement | null = null
  document.addEventListener(
    'pointermove',
    (e) => {
      const t = (e.target as HTMLElement).closest?.('.tilt') as HTMLElement | null
      if (last && last !== t) {
        last.style.transform = ''
        last.classList.remove('tilting')
      }
      last = t
      if (!t) return
      const r = t.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5
      t.classList.add('tilting')
      t.style.transform = `perspective(900px) rotateX(${(-y * 11).toFixed(2)}deg) rotateY(${(x * 14).toFixed(2)}deg) translateY(-6px) scale(1.01)`
      t.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%')
      t.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%')
    },
    { passive: true },
  )
  document.addEventListener('pointerleave', () => {
    if (last) {
      last.style.transform = ''
      last = null
    }
  })
}

export function confetti() {
  if (RM) return
  const c = document.createElement('canvas')
  c.className = 'confetti'
  document.body.appendChild(c)
  const x = c.getContext('2d')
  if (!x) {
    c.remove()
    return
  }
  const W = (c.width = innerWidth),
    H = (c.height = innerHeight),
    cs = getComputedStyle(document.documentElement),
    cols = ['--p4', '--p3', '--p2', '--p6', '--p1', '--p5'].map((v) => cs.getPropertyValue(v).trim() || '#ffc93c'),
    P = [...Array(140)].map(() => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3,
      y: H * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 4,
      r: Math.random() * 6 + 4,
      c: cols[(Math.random() * 6) | 0],
      a: Math.random() * 6,
      s: (Math.random() - 0.5) * 0.3,
    }))
  let f = 0
  ;(function tick() {
    x.clearRect(0, 0, W, H)
    P.forEach((p) => {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.35
      p.vx *= 0.99
      p.a += p.s
      x.save()
      x.translate(p.x, p.y)
      x.rotate(p.a)
      x.fillStyle = p.c
      x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2)
      x.restore()
    })
    if (++f < 150) requestAnimationFrame(tick)
    else c.remove()
  })()
}
