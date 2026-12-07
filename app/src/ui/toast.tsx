import { useEffect, useState } from 'react'

type T = { id: number; text: React.ReactNode; cls: string; out?: boolean }
let items: T[] = []
let n = 0
const subs = new Set<(t: T[]) => void>()
const set = (t: T[]) => {
  items = t
  subs.forEach((s) => s(items))
}

export function toast(text: React.ReactNode, cls = '') {
  const id = ++n,
    long = cls === 'badge'
  set([...items, { id, text, cls }])
  setTimeout(() => set(items.map((x) => (x.id === id ? { ...x, out: true } : x))), long ? 3200 : 1300)
  setTimeout(() => set(items.filter((x) => x.id !== id)), long ? 3700 : 1800)
}

export function Toasts() {
  const [list, setList] = useState(items)
  useEffect(() => {
    subs.add(setList)
    return () => {
      subs.delete(setList)
    }
  }, [])
  return (
    <div id="toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`toast ${t.cls}${t.out ? ' out' : ''}`}>
          {t.text}
        </div>
      ))}
    </div>
  )
}
