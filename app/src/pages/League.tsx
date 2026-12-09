import { useEffect, useState } from 'react'
import { useApp } from '../state/store'
import { BadgeGrid, Ring, usePaint } from '../ui/common'
import { dshort, weekKey } from '../lib/util'
import { leagueRows, type LeagueRow } from '../account'
import { t } from '../lib/i18n'

export function League() {
  usePaint('var(--p4)')
  const { S, account } = useApp()
  const w = weekKey(),
    mine = S.xpw[w] || 0
  const lastW = Object.entries(S.xpw)
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .slice(0, 6)
  const best = Math.max(0, ...Object.values(S.xpw))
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
        <h1 className="mega sm">{t('Clasament')}</h1>
        <p className="lead">{t('Liga săptămânii: cine exersează cel mai mult de luni până duminică.')}</p>
      </header>
      <div className="glass practice tilt" style={{ '--sc': 'var(--p4)' } as React.CSSProperties}>
        <Ring p={best ? Math.round((mine / best) * 100) : 0} c="var(--p4)" big={best ? Math.round((mine / best) * 100) + '%' : '–'} small={t('din cea mai bună')} />
        <div>
          <b>{t('Săptămâna asta')}</b>
          <span>{t('Bara crește la fiecare răspuns corect, lecție, articol, antrenament de vorbit, scenariu și provocare. 100% = cea mai bună săptămână a ta.')}</span>
        </div>
      </div>
      <div className="card">
        <h3>{t('Liga săptămânii')}</h3>
        {account.mode !== 'cloud' ? (
          <p className="sub">{t('Clasamentul cu alții funcționează când intri cu contul tău. Acum vezi doar progresul tău.')}</p>
        ) : rows === null ? (
          <p className="note">{t('Se încarcă…')}</p>
        ) : rows === 'err' ? (
          <p className="sub">{t('Clasamentul nu se poate încărca acum.')}</p>
        ) : (
          <>
            {rows.length > 0 && (
              <ol className="league">
                {rows.map((r, i) => (
                  <li key={r.id} className={r.id === account.uid ? 'me' : ''}>
                    <span className="pos">{i + 1}</span>
                    <span className="av sm">{(r.name || '?').trim()[0] || '?'}</span>
                    <span className="nm">
                      {r.name || t('Cineva')}
                      {r.id === account.uid ? ' (tu)' : ''}
                      <small>{t('nivel {0}', [r.lv])}</small>
                    </span>
                    <span className="bar lbar" style={{ '--sc': 'var(--p4)' } as React.CSSProperties}>
                      <i style={{ width: Math.max(4, Math.round((r.xp / Math.max(1, rows[0].xp)) * 100)) + '%' }} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {rows.length < 2 && <p className="sub">{t('Deocamdată ești singur în ligă. Invită-ți prietenii să intre în aplicație.')}</p>}
          </>
        )}
      </div>
      <div className="card">
        <h3>{t('Săptămânile tale')}</h3>
        {lastW.length ? (
          <table>
            <tbody>
              {lastW.map(([k, v]) => (
                <tr key={k}>
                  <td>{t('Săptămâna din {0}', [dshort(k)])}</td>
                  <td style={{ width: '45%' }}>
                    <span className="bar" style={{ '--sc': 'var(--p4)' } as React.CSSProperties}>
                      <i style={{ width: Math.max(4, Math.round((v / Math.max(1, best)) * 100)) + '%' }} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="sub">{t('Încă n-ai exersat săptămâna asta. Fă o lecție ca să intri în ligă.')}</p>
        )}
      </div>
      <div className="card">
        <h3>{t('Insignele tale')}</h3>
        <BadgeGrid />
      </div>
    </>
  )
}
