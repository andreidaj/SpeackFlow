import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { content } from '../content'
import { useApp } from '../state/store'
import { openMistakes } from '../state/logic'
import { usePaint } from '../ui/common'
import { norm } from '../lib/util'
import { say } from '../lib/speech'
import { t } from '../lib/i18n'

/** De unde vine un cuvânt: prima lecție care îl conține (altfel, un articol citit). */
function sourcesOf(): Record<string, string> {
  const out: Record<string, string> = {}
  const ls = Object.values(content().lessons).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  for (const l of ls) for (const [e] of l.words) if (!out[e]) out[e] = l.title
  return out
}

const ART = 'Din articole'
const strength = (b: number | undefined) => ((b ?? 0) >= 3 ? { t: t('fixat'), c: 's3' } : (b ?? 0) >= 1 ? { t: t('în curs'), c: 's2' } : { t: t('nou'), c: 's0' })

/** „Cuvintele mele”: toate cuvintele învățate, cu căutare, filtru pe lecție și pronunție. */
export function Words() {
  usePaint('var(--p2)')
  const nav = useNavigate()
  const { S } = useApp()
  const [q, setQ] = useState('')
  const [src, setSrc] = useState('')
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const [sort, setSort] = useState<'az' | 'lectie' | 'slab'>('lectie')
  const from = useMemo(sourcesOf, [])
  const bad = new Set(openMistakes().filter((m) => m.t === 'word' || m.t === 'write').map((m) => (m.item as string[])[0]))
  const all = Object.entries(S.learned).map(([e, r]) => ({ e, r, src: from[e] ?? ART, b: S.srs[e]?.b }))
  const groups = [...new Set(all.map((w) => w.src))]
  const order = Object.values(from)
  groups.sort((a, b) => (a === ART ? 1 : b === ART ? -1 : order.indexOf(a) - order.indexOf(b)))
  const nq = norm(q)
  const list = all
    .filter((w) => (!src || w.src === src) && (!nq || norm(w.e).includes(nq)))
    .sort((a, b) =>
      sort === 'az'
        ? a.e.localeCompare(b.e)
        : sort === 'slab'
          ? (bad.has(b.e) ? 1 : 0) - (bad.has(a.e) ? 1 : 0) || (a.b ?? -1) - (b.b ?? -1) || a.e.localeCompare(b.e)
          : groups.indexOf(a.src) - groups.indexOf(b.src),
    )
  return (
    <>
      <header className="phead">
        <button className="ghost" onClick={() => nav('/exerseaza')}>{t('← Exersează')}</button>
        <h1 className="mega sm">{t('Cuvintele mele')}</h1>
        <p className="lead">
          {all.length ? t('{0} cuvinte învățate. Apasă pe un cuvânt ca să-l auzi, iar traducerea apare doar dacă o ceri.', [all.length]) : t('Aici apar toate cuvintele pe care le înveți în lecții și articole.')}
        </p>
      </header>
      {all.length > 0 && (
        <div className="wfilter">
          <input type="text" placeholder={t('Caută un cuvânt în engleză…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Caută un cuvânt')} />
          <select value={src} onChange={(e) => setSrc(e.target.value)} aria-label={t('Filtrează după lecție')}>
            <option value="">{t('Toate lecțiile')}</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {t(g)}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t('Ordonează')}>
            <option value="lectie">{t('După lecție')}</option>
            <option value="az">{t('Alfabetic')}</option>
            <option value="slab">{t('Cele mai slabe întâi')}</option>
          </select>
        </div>
      )}
      {all.length === 0 ? (
        <div className="glass empty">
          <b>{t('Încă nu ai cuvinte învățate.')}</b>
          <span>{t('Fă o lecție sau citește un articol, iar cuvintele noi apar aici.')}</span>
        </div>
      ) : list.length === 0 ? (
        <div className="glass empty">
          <b>{t('Niciun cuvânt nu se potrivește.')}</b>
          <span>{t('Încearcă altă căutare.')}</span>
        </div>
      ) : (
        <div className="glass wlist">
          {list.map((w, i) => {
            const s = strength(w.b)
            const head = sort === 'lectie' && !src && (i === 0 || list[i - 1].src !== w.src)
            return (
              <div key={w.e}>
                {head && <h3 className="wgroup">{t(w.src)}</h3>}
                <div className="wrow">
                  <button className="we" onClick={() => say(w.e, 0.9)} aria-label={t('Ascultă „{0}”', [w.e])}>
                    <span aria-hidden="true">▶</span> {w.e}
                  </button>
                  {shown[w.e] ? (
                    <button className="wr" onClick={() => setShown({ ...shown, [w.e]: false })} title={t('Ascunde traducerea')}>
                      {w.r}
                    </button>
                  ) : (
                    <button className="wt" onClick={() => setShown({ ...shown, [w.e]: true })}>{t('Traducere')}</button>
                  )}
                  <span className={'ws ' + (bad.has(w.e) ? 's1' : s.c)}>{bad.has(w.e) ? t('îți scapă des') : s.t}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
