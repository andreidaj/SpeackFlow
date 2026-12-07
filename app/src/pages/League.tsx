import { useEffect, useState } from 'react'
import { useApp } from '../state/store'
import { BadgeGrid, Ring, usePaint } from '../ui/common'
import { dshort, weekKey } from '../lib/util'
import { leagueRows, type LeagueRow } from '../account'

export function League() {
  usePaint('var(--p4)')
  const { S, account } = useApp()
  const w = weekKey(),
    mine = S.xpw[w] || 0
  const lastW = Object.entries(S.xpw)
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .slice(0, 6)
  const [rows, setRows] = useState<LeagueRow[] | null | 'err'>(null)
  useEffect(() => {
    if (account.mode !== 'cloud') return
    leagueRows(w)
      .then(setRows)
      .catch(() => setRows('err'))
  }, [account.mode, w])

  return (
    <>
      <header className="phead">
        <h1 className="mega sm">Clasament</h1>
        <p className="lead">Liga săptămânii: cine strânge cele mai multe XP de luni până duminică.</p>
      </header>
      <div className="glass practice tilt" style={{ '--sc': 'var(--p4)' } as React.CSSProperties}>
        <Ring p={100} c="var(--p4)" big={mine} small="XP" />
        <div>
          <b>Săptămâna asta</b>
          <span>Câștigi XP la fiecare răspuns corect, lecție, articol, antrenament de vorbit, scenariu și provocare.</span>
        </div>
      </div>
      <div className="card">
        <h3>Liga săptămânii</h3>
        {account.mode !== 'cloud' ? (
          <p className="sub">Clasamentul cu alții funcționează când intri cu contul tău. Acum vezi doar punctele tale.</p>
        ) : rows === null ? (
          <p className="note">Se încarcă…</p>
        ) : rows === 'err' ? (
          <p className="sub">Clasamentul nu se poate încărca acum.</p>
        ) : (
          <>
            {rows.length > 0 && (
              <ol className="league">
                {rows.map((r, i) => (
                  <li key={r.id} className={r.id === account.uid ? 'me' : ''}>
                    <span className="pos">{i + 1}</span>
                    <span className="av sm">{(r.name || '?').trim()[0] || '?'}</span>
                    <span className="nm">
                      {r.name || 'Cineva'}
                      {r.id === account.uid ? ' (tu)' : ''}
                      <small>nivel {r.lv}</small>
                    </span>
                    <b>{r.xp} XP</b>
                  </li>
                ))}
              </ol>
            )}
            {rows.length < 2 && <p className="sub">Deocamdată ești singur în ligă. Invită-ți prietenii să intre în aplicație.</p>}
          </>
        )}
      </div>
      <div className="card">
        <h3>Săptămânile tale</h3>
        {lastW.length ? (
          <table>
            <tbody>
              {lastW.map(([k, v]) => (
                <tr key={k}>
                  <td>Săptămâna din {dshort(k)}</td>
                  <td>
                    <b>{v} XP</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="sub">Încă nu ai XP. Fă o lecție ca să intri în ligă.</p>
        )}
      </div>
      <div className="card">
        <h3>Insignele tale</h3>
        <BadgeGrid />
      </div>
    </>
  )
}
