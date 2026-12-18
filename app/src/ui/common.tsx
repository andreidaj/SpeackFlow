import { useEffect, useState, type ReactNode } from 'react'
import { paint } from '../lib/fx'
import { safeRich, shuffle, tidy } from '../lib/util'
import { say, useDictation } from '../lib/speech'
import { content, gramMoreFor } from '../content'
import { getS } from '../state/store'
import { levelProgress } from '../state/logic'
import { ORDER, type Level } from '../content/types'
import type { Mistake } from '../state/types'
import { quotaSubscribe, refreshQuota, type Quota as Q } from '../ai'
import { t, tx } from '../lib/i18n'

const ICON: Record<string, ReactNode> = {
  acasa: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  lectii: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
      <path d="M8 7h8M8 11h6" />
    </>
  ),
  vorbeste: (
    <>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8" />
    </>
  ),
  articole: (
    <>
      <path d="M4 5h13v15H6a2 2 0 0 1-2-2z" />
      <path d="M17 9h3v9a2 2 0 0 1-2 2" />
      <path d="M7 9h7M7 13h7M7 16h4" />
    </>
  ),
  exerseaza: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  evolutie: (
    <>
      <path d="M3 20h18" />
      <path d="M6 16v-5M11 16V6M16 16v-8M21 16V9" />
    </>
  ),
  clasament: (
    <>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
    </>
  ),
  profil: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  mai: (
    <>
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </>
  ),
}

export const Icon = ({ k, s = 22 }: { k: string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICON[k]}
  </svg>
)

export const Cube = () => (
  <div className="scene" aria-hidden="true">
    <div className="orbit">
      <i />
      <i />
    </div>
    <div className="orbit b">
      <i />
    </div>
    <div className="cube">
      <i className="f1">Hello</i>
      <i className="f2">Salut</i>
      <i className="f3">EN</i>
      <i className="f4">IT</i>
      <i className="f5">A1→B2</i>
      <i className="f6">Wow</i>
    </div>
  </div>
)

export const Ring = ({ p, c, big, small }: { p: number; c: string; big: ReactNode; small: ReactNode }) => (
  <div className="ring" style={{ '--p': Math.max(0, Math.min(100, p)), '--c': c } as React.CSSProperties}>
    <div>
      <b>{big}</b>
      <span>{small}</span>
    </div>
  </div>
)

export const Stars = ({ n }: { n: number }) => (
  <span className="stars" aria-label={t('{0} din 3 stele', [n])}>
    {[1, 2, 3].map((i) => (
      <i key={i} className={i <= n ? 'on' : ''}>
        ★
      </i>
    ))}
  </span>
)

/** HTML de încredere din conținut (regulile de gramatică au <b>, <mark>, <i>, <br>). */
export const Rich = ({ html, as: Tag = 'span', className }: { html: string; as?: 'span' | 'p' | 'div'; className?: string }) => (
  <Tag className={className} dangerouslySetInnerHTML={{ __html: safeRich(html) }} />
)

/** Setează culoarea de accent a paginii. */
export function usePaint(c: string) {
  useEffect(() => {
    paint(c)
  }, [c])
}

/** Variante de răspuns: după alegere, varianta bună devine verde, cea greșită roșie. */
export function Options({
  options,
  correct,
  onDone,
  two,
  shuffleOnce = true,
}: {
  options: string[]
  correct: string
  onDone: (ok: boolean, chosen: string) => void
  two?: boolean
  shuffleOnce?: boolean
}) {
  const [list] = useState(() => (shuffleOnce ? shuffle(options) : options))
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <div className={`opts${two ? ' two' : ''}`}>
      {list.map((o, i) => (
        <button
          key={i}
          disabled={chosen !== null}
          className={chosen !== null ? (o === correct ? 'right' : o === chosen ? 'wrong' : '') : ''}
          onClick={() => {
            setChosen(o)
            onDone(o === correct, o)
          }}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

/** Cuvântul mare care se „întoarce” și arată traducerea după răspuns. */
export function FlipWord({ front, back, flipped }: { front: string; back: string; flipped: boolean }) {
  return (
    <div className="flip3d">
      {flipped ? (
        <div key="b" className="fbk big">
          {back}
        </div>
      ) : (
        <div key="f" className="ff big">
          {front}
        </div>
      )}
    </div>
  )
}

/** Caseta „Corect! / Nu chiar.” cu explicația „De ce?” și butonul Continuă. */
export function Feedback({ ok, children, why, onNext, nextLabel = t('Continuă') }: { ok: boolean; children?: ReactNode; why?: ReactNode; onNext?: () => void; nextLabel?: string }) {
  return (
    <div className={`fb ${ok ? 'ok' : 'no'}`}>
      <b>{ok ? t('Corect!') : t('Nu chiar.')}</b> {children}
      {why ? (
        <p className="why">
          <b>{t('De ce?')}</b> {why}
        </p>
      ) : null}
      {onNext && (
        <div className="row">
          <button className="go" autoFocus onClick={onNext}>
            {nextLabel}
          </button>
        </div>
      )}
    </div>
  )
}

export interface Fix {
  wrong: string
  right: string
  why: string
}
export const FixList = ({ fx }: { fx: Fix[] }) => (
  <ul className="wl">
    {fx.map((f, i) => (
      <li key={i}>
        <s>{f.wrong}</s> → <mark>{f.right}</mark>
        <br />
        <span className="note">{f.why}</span>
      </li>
    ))}
  </ul>
)

export const ErrCard = ({ m }: { m: Partial<Mistake> & { q: string; your: string; right: string; why: string } }) => (
  <div className="err">
    <span className="tag">
      {m.sec ? t(m.sec) : t('Greșeală')}
      {m.topic ? ' · ' + m.topic : ''}
      {m.n && m.n > 1 ? t(' · greșit de {0} ori', [m.n]) : ''}
      {m.fixed ? t(' · corectat') : ''}
    </span>
    <p className="eq">{m.q}</p>
    <p>
      <s>{m.your}</s> → <mark>{m.right}</mark>
    </p>
    {m.why ? (
      <p className="why">
        <b>{t('De ce?')}</b> {m.why}
      </p>
    ) : null}
  </div>
)

export function BadgeGrid() {
  const S = getS()
  return (
    <div className="badges">
      {content().badges.map((b) => {
        const g = S.badges[b.id]
        return (
          <div key={b.id} className={`badge${g ? ' got' : ''}`}>
            <i>{g ? '★' : '?'}</i>
            <b>{t(b.name)}</b>
            <span>{t(b.desc)}</span>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Butonul de microfon: adaugă ce spui la textul din câmp.
 * Nu apare deloc dacă browserul nu are recunoaștere de voce.
 */
export function MicButton({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const d = useDictation()
  return (
    <>
      <button
        className="mic"
        type="button"
        onClick={() => {
          if (d.on) return d.stop()
          const base = value
          let last = ''
          d.start(
            (t) => {
              last = t
              onChange((base + ' ' + t).trim())
            },
            (fin) => {
              const t = fin || last
              if (t) onChange((base + ' ' + tidy(t)).trim())
            },
          )
        }}
      >
        {d.on ? t('■ Oprește') : t('● Vorbește')}
      </button>
      <MicNote d={d} />
    </>
  )
}

/** Mesajul de sub microfon: „Te ascult…” sau de ce nu merge. */
export function MicNote({ d }: { d: { on: boolean; error: string; pack: string; install: () => void } }) {
  if (d.on) return <p className="micnote on">{t('Te ascult… vorbește în engleză, apoi apasă Oprește.')}</p>
  if (d.error)
    return (
      <div className="micnote err" role="alert">
        {d.error}
        {d.pack === 'need' && (
          <div className="row">
            <button type="button" className="go" onClick={d.install}>
              {t('Descarcă pachetul de voce')}
            </button>
          </div>
        )}
      </div>
    )
  return null
}

export const Loading = ({ title, sub, progress }: { title: string; sub: string; progress?: number }) => (
  <div className="card load">
    <span className="tag">{t('Se pregătește')}</span>
    <div className="mid">{title}</div>
    <p className="sub">{sub}</p>
    <div className="bar">
      <i style={{ width: (progress ?? 30) + '%' }} />
    </div>
    <p className="note">{t('Se scrie conținutul…')}</p>
  </div>
)

/** Butonul „Vezi mai mult” sub o regulă de gramatică: deschide un tabel (de ex. verbele neregulate).
 *  Datele vin din continut/gramatica-detalii.json; dacă regula nu are nimic acolo, nu apare nimic. */
export function GramMoreBox({ lessonId }: { lessonId: string }) {
  const g = gramMoreFor(lessonId)
  const [open, setOpen] = useState(false)
  if (!g) return null
  return (
    <div className="gmore">
      <button className="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t('Ascunde') : t('Vezi mai mult')} <span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="gmore-in">
          <h3>{g.title}</h3>
          {g.intro && <Rich as="p" html={g.intro} />}
          <div className="gmore-scroll">
            <table>
              <thead>
                <tr>
                  {g.cols.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.join('|')} tabIndex={0} title={t('Apasă ca să auzi')} onClick={() => say(g.speak.map((i) => r[i]).join(', '), 0.85)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); say(g.speak.map((i) => r[i]).join(', '), 0.85) } }}>
                    {r.map((c, i) => (
                      <td key={i} className={i === 0 ? 'b' : ''}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {g.note && <Rich as="p" className="sm" html={g.note} />}
        </div>
      )}
    </div>
  )
}

/** „Mai ai X din 10 folosiri azi.” O conversație, un scenariu, un articol sau o analiză = 1 folosire. */
export function useQuota() {
  const [q, setQ] = useState<Q | null>(null)
  useEffect(() => {
    const off = quotaSubscribe(setQ)
    refreshQuota()
    return off
  }, [])
  return q
}
export function Quota({ talk, both }: { talk?: boolean; both?: boolean }) {
  const q = useQuota()
  if (!q) return null
  if (talk && q.left)
    return (
      <p className={`quota${q.talksLeft ? '' : ' none'}`}>
        {q.talksLeft ? (
          <>{tx('Mai ai {0} din {1} conversații față în față azi (și {2} din {3} folosiri în total).', [<b>{q.talksLeft}</b>, q.talkLimit, q.left, q.limit])}</>
        ) : (
          <>{t('Ai făcut azi cele {0} conversații față în față. Revino mâine; mai ai {1} folosiri pentru scenarii, articole și analize.', [q.talkLimit, q.left])}</>
        )}
      </p>
    )
  return (
    <p className={`quota${q.left ? '' : ' none'}`}>
      {q.left ? (
        <>{t('Mai ai')}{' '}<b>{q.left}</b>{' '}{t('din')}{' '}{q.limit}{' '}{t('folosiri azi. O conversație, un scenariu, un articol sau o analiză = 1 folosire.')}{both && <>{tx('Conversații față în față rămase: {0} din {1}.', [<b>{Math.min(q.talksLeft, q.left)}</b>, q.talkLimit])}</>}
        </>
      ) : (
        <>{t('Ai folosit cele {0} folosiri de azi. Revino mâine; lecțiile și exercițiile merg în continuare.', [q.limit])}</>
      )}
    </p>
  )
}

/** Evoluția ta: o bară care se umple spre nivelul următor (în loc de puncte XP). */
export function Evo({ small }: { small?: boolean }) {
  const S = getS()
  const lv = (S.level || 'A1') as Level
  const i = ORDER.indexOf(lv),
    ni = ORDER[i + 1],
    p = ni ? levelProgress(lv) : 100
  return (
    <span className={`evo${small ? ' sm' : ''}`} title={ni ? t('Spre {0}: {1}%', [ni, p]) : t('Cel mai înalt nivel')}>
      <span className="evolab">{ni ? `${lv} → ${ni}` : lv}</span>
      <span className="bar" style={{ '--sc': 'var(--p2)' } as React.CSSProperties}>
        <i style={{ width: Math.max(4, p) + '%' }} />
      </span>
    </span>
  )
}
