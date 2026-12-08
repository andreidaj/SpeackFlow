import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cube, usePaint } from '../ui/common'
import { firstRoute } from '../routes'
import { accountsOn, authMsg, enterLocal, forgotPassword, resendConfirm, signIn, signInGoogle, signUp } from '../account'
import { useApp } from '../state/store'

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

  // Dacă intrarea în cont s-a terminat (link din email deschis în alt tab, Google), mergem mai departe.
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
      setUnconfirmed(m.startsWith('Contul nu e confirmat'))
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
            <>
              Gata! Ți-am trimis un email de confirmare pe <b>{email.trim()}</b>. Apasă pe linkul din el și contul pornește. Nu-l găsești? Verifică și folderul Spam.
            </>,
          )
      } else {
        await forgotPassword(email)
        setInfo(
          <>
            Dacă există un cont cu <b>{email.trim()}</b>, ți-am trimis un link pentru o parolă nouă.
          </>,
        )
      }
    })

  return (
    <>
      <section className="hero glass login">
        <div className="hcopy">
          <span className="tag">SpeakFlow · engleză</span>
          <h1 className="mega">
            Vorbește engleza <span className="grad">fără să te blochezi.</span>
          </h1>
          <p className="lead">10 minute pe zi. Cuvinte, gramatică, vorbit la microfon, scenarii din viața reală și articole despre IT, toate pe nivelul tău.</p>
          <div id="auth" className="auth glass2">
            {on ? (
              <>
                <div className="authtabs" role="tablist">
                  <button role="tab" aria-selected={mode !== 'new'} className={mode !== 'new' ? 'on' : ''} onClick={() => go('in')}>
                    Intră în cont
                  </button>
                  <button role="tab" aria-selected={mode === 'new'} className={mode === 'new' ? 'on' : ''} onClick={() => go('new')}>
                    Cont nou
                  </button>
                </div>
                <p className="sub">
                  {mode === 'new'
                    ? 'Progresul se salvează în cont și îl regăsești pe orice dispozitiv.'
                    : mode === 'forgot'
                      ? 'Scrie emailul contului și îți trimitem un link pentru o parolă nouă.'
                      : 'Bine ai revenit! Intră cu emailul și parola.'}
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
                      <label>
                        Numele tău
                        <input type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Andrei" />
                      </label>
                    )}
                    <label>
                      Email
                      <input type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="numele@exemplu.ro" />
                    </label>
                    {mode !== 'forgot' && (
                      <label>
                        Parolă
                        <span className="passrow">
                          <input
                            type={show ? 'text' : 'password'}
                            autoComplete={mode === 'new' ? 'new-password' : 'current-password'}
                            required
                            minLength={mode === 'new' ? 8 : undefined}
                            value={pass}
                            onChange={(e) => setPass(e.target.value)}
                            placeholder={mode === 'new' ? 'cel puțin 8 caractere' : ''}
                          />
                          <button type="button" className="ghost tiny" onClick={() => setShow(!show)} aria-label={show ? 'Ascunde parola' : 'Arată parola'}>
                            {show ? 'Ascunde' : 'Arată'}
                          </button>
                        </span>
                      </label>
                    )}
                    <button className="go wide" type="submit" disabled={busy}>
                      {busy ? 'Așteaptă…' : mode === 'new' ? 'Creează contul' : mode === 'forgot' ? 'Trimite linkul' : 'Intră'}
                    </button>
                  </form>
                )}
                {err && (
                  <p className="note autherr" role="alert">
                    {err}
                  </p>
                )}
                {unconfirmed && (
                  <button className="ghost tiny" disabled={busy} onClick={() => run(async () => { await resendConfirm(email); setInfo(<>Ți-am trimis din nou emailul de confirmare pe <b>{email.trim()}</b>.</>) })}>
                    Trimite din nou emailul de confirmare
                  </button>
                )}
                <div className="authlinks">
                  {mode === 'in' && (
                    <button className="ghost tiny" onClick={() => go('forgot')}>
                      Am uitat parola
                    </button>
                  )}
                  {mode === 'forgot' && (
                    <button className="ghost tiny" onClick={() => go('in')}>
                      ← Înapoi la intrare
                    </button>
                  )}
                  {info && mode === 'new' && (
                    <button className="ghost tiny" onClick={() => go('in')}>
                      Am confirmat, vreau să intru
                    </button>
                  )}
                </div>
                <div className="orline">
                  <span>sau</span>
                </div>
                <button className="glassbtn wide" onClick={() => run(signInGoogle)}>
                  Continuă cu Google
                </button>
              </>
            ) : (
              <>
                <h3>Intră în aplicație</h3>
                <p className="sub">Conturile nu sunt pornite încă, așa că progresul se salvează doar pe acest dispozitiv.</p>
              </>
            )}
            <button
              className={on ? 'ghost wide' : 'go wide'}
              onClick={() => {
                enterLocal()
                nav(firstRoute())
              }}
            >
              Continuă fără cont
            </button>
          </div>
        </div>
        <Cube />
      </section>
      <div className="tiles3">
        <div className="tile tilt" style={{ '--c': 'var(--p2)' } as React.CSSProperties}>
          <b>48 de lecții</b>
          <span>pe 4 niveluri, cu stele de câștigat</span>
        </div>
        <div className="tile tilt" style={{ '--c': 'var(--p3)' } as React.CSSProperties}>
          <b>Vorbește liber</b>
          <span>microfon, pronunție și scenarii reale</span>
        </div>
        <div className="tile tilt" style={{ '--c': 'var(--p6)' } as React.CSSProperties}>
          <b>XP și clasament</b>
          <span>insigne și ligă săptămânală</span>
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
