import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cube, usePaint } from '../ui/common'
import { firstRoute } from '../routes'
import { accountsOn, authMsg, enterLocal, forgotPassword, resendConfirm, signIn, signUp } from '../account'
import { useApp } from '../state/store'
import { t, tx } from '../lib/i18n'

type Mode = 'in' | 'new' | 'forgot'

export function Login() {
  usePaint('var(--p1)')
  const nav = useNavigate()
  const { account } = useApp()
  const [mode, setMode] = useState<Mode>('in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState<ReactNode>(null)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const on = accountsOn()

  // Dacă intrarea în cont s-a terminat (link din email deschis în alt tab), mergem mai departe.
  useEffect(() => {
    if (account.mode === 'cloud') nav(firstRoute(), { replace: true })
  }, [account.mode, nav])

  const go = (m: Mode) => {
    setMode(m)
    setErr('')
    setInfo(null)
    setUnconfirmed(false)
  }

  const run = async (f: () => Promise<void>) => {
    setBusy(true)
    setErr('')
    setInfo(null)
    try {
      await f()
    } catch (e) {
      const m = authMsg(e)
      setErr(m)
      setUnconfirmed(m.startsWith(t('Contul nu e confirmat')))
    } finally {
      setBusy(false)
    }
  }

  const submit = () =>
    run(async () => {
      if (mode === 'in') {
        await signIn(email, pass)
      } else if (mode === 'new') {
        const r = await signUp(name, email, pass)
        if (r === 'confirm')
          setInfo(
            <>{tx('Gata! Ți-am trimis un email de confirmare pe {0}. Apasă pe linkul din el și contul pornește. Nu-l găsești? Verifică și folderul Spam.', [<b>{email.trim()}</b>])}</>,
          )
      } else {
        await forgotPassword(email)
        setInfo(
          <>{tx('Dacă există un cont cu {0}, ți-am trimis un link pentru o parolă nouă.', [<b>{email.trim()}</b>])}</>,
        )
      }
    })

  return (
    <>
      <section className="hero glass login">
        <div className="hcopy">
          <span className="tag">{t('SpeakFlow · engleză')}</span>
          <h1 className="mega">{t('Vorbește engleza')}{' '}<span className="grad">{t('fără să te blochezi.')}</span>
          </h1>
          <p className="lead">{t('10 minute pe zi. Cuvinte, gramatică, vorbit la microfon, scenarii din viața reală și articole despre IT, toate pe nivelul tău.')}</p>
          <div id="auth" className="auth glass2">
            {on ? (
              <>
                <div className="authtabs" role="tablist">
                  <button role="tab" aria-selected={mode !== 'new'} className={mode !== 'new' ? 'on' : ''} onClick={() => go('in')}>{t('Intră în cont')}</button>
                  <button role="tab" aria-selected={mode === 'new'} className={mode === 'new' ? 'on' : ''} onClick={() => go('new')}>{t('Cont nou')}</button>
                </div>
                <p className="sub">
                  {mode === 'new'
                    ? t('Progresul se salvează în cont și îl regăsești pe orice dispozitiv.')
                    : mode === 'forgot'
                      ? t('Scrie emailul contului și îți trimitem un link pentru o parolă nouă.')
                      : t('Bine ai revenit! Intră cu emailul și parola.')}
                </p>
                {info ? (
                  <p className="authinfo">{info}</p>
                ) : (
                  <form
                    className="authform"
                    onSubmit={(e) => {
                      e.preventDefault()
                      submit()
                    }}
                  >
                    {mode === 'new' && (
                      <label>{tx('Numele tău{0}', [<input type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('ex. Andrei')} />])}</label>
                    )}
                    <label>
                      Email
                      <input type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('numele@exemplu.ro')} />
                    </label>
                    {mode !== 'forgot' && (
                      <label>{t('Parolă')}<span className="passrow">
                          <input
                            type={show ? 'text' : 'password'}
                            autoComplete={mode === 'new' ? 'new-password' : 'current-password'}
                            required
                            minLength={mode === 'new' ? 8 : undefined}
                            value={pass}
                            onChange={(e) => setPass(e.target.value)}
                            placeholder={mode === 'new' ? t('cel puțin 8 caractere') : ''}
                          />
                          <button type="button" className="ghost tiny" onClick={() => setShow(!show)} aria-label={show ? t('Ascunde parola') : t('Arată parola')}>
                            {show ? t('Ascunde') : t('Arată')}
                          </button>
                        </span>
                      </label>
                    )}
                    <button className="go wide" type="submit" disabled={busy}>
                      {busy ? t('Așteaptă…') : mode === 'new' ? t('Creează contul') : mode === 'forgot' ? t('Trimite linkul') : t('Intră')}
                    </button>
                  </form>
                )}
                {err && (
                  <p className="note autherr" role="alert">
                    {err}
                  </p>
                )}
                {unconfirmed && (
                  <button className="ghost tiny" disabled={busy} onClick={() => run(async () => { await resendConfirm(email); setInfo(<>{tx('Ți-am trimis din nou emailul de confirmare pe {0}.', [<b>{email.trim()}</b>])}</>) })}>{t('Trimite din nou emailul de confirmare')}</button>
                )}
                <div className="authlinks">
                  {mode === 'in' && (
                    <button className="ghost tiny" onClick={() => go('forgot')}>{t('Am uitat parola')}</button>
                  )}
                  {mode === 'forgot' && (
                    <button className="ghost tiny" onClick={() => go('in')}>{t('← Înapoi la intrare')}</button>
                  )}
                  {info && mode === 'new' && (
                    <button className="ghost tiny" onClick={() => go('in')}>{t('Am confirmat, vreau să intru')}</button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h3>{t('Intră în aplicație')}</h3>
                <p className="sub">{t('Conturile nu sunt pornite încă, așa că progresul se salvează doar pe acest dispozitiv.')}</p>
              </>
            )}
            <button
              className={on ? 'ghost wide' : 'go wide'}
              onClick={() => {
                enterLocal()
                nav(firstRoute())
              }}
            >{t('Continuă fără cont')}</button>
          </div>
        </div>
        <Cube />
      </section>
      <div className="tiles3">
        <div className="tile tilt" style={{ '--c': 'var(--p2)' } as React.CSSProperties}>
          <b>{t('48 de lecții')}</b>
          <span>{t('pe 4 niveluri, cu stele de câștigat')}</span>
        </div>
        <div className="tile tilt" style={{ '--c': 'var(--p3)' } as React.CSSProperties}>
          <b>{t('Vorbește liber')}</b>
          <span>{t('microfon, pronunție și scenarii reale')}</span>
        </div>
        <div className="tile tilt" style={{ '--c': 'var(--p6)' } as React.CSSProperties}>
          <b>{t('Progres și clasament')}</b>
          <span>{t('insigne și ligă săptămânală')}</span>
        </div>
      </div>
      <p style={{ textAlign: 'center', margin: '18px 0 8px', fontSize: 14, opacity: 0.75 }}>
        <a href="/confidentialitate" style={{ color: 'inherit' }}>
          Politica de confidențialitate
        </a>
      </p>
    </>
  )
}
