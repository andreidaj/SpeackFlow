import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cube, usePaint } from '../ui/common'
import { firstRoute } from '../routes'
import { accountsOn, enterLocal, signInEmail, signInGoogle } from '../account'
import { useApp } from '../state/store'

export function Login() {
  usePaint('var(--p1)')
  const nav = useNavigate()
  const { account } = useApp()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'err' | 'temp'>('idle')
  const on = accountsOn()

  // Dacă intrarea în cont s-a terminat (link din email deschis în alt tab), mergem mai departe.
  useEffect(() => {
    if (account.mode === 'cloud') nav(firstRoute(), { replace: true })
  }, [account.mode, nav])

  const sendLink = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setState('err')
    setState('sending')
    try {
      await signInEmail(email.trim())
      setState('sent')
    } catch (e) {
      setState((e as Error).message === 'disposable_email' ? 'temp' : 'err')
    }
  }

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
                <h3>Intră în cont</h3>
                <p className="sub">Progresul se salvează în cont și îl regăsești pe orice dispozitiv. Nu ai nevoie de parolă.</p>
                <button className="go wide" onClick={() => signInGoogle().catch(() => setState('err'))}>
                  Continuă cu Google
                </button>
                {state === 'sent' ? (
                  <p className="sub">
                    Ți-am trimis un link pe <b>{email}</b>. Deschide-l de pe acest dispozitiv ca să intri.
                  </p>
                ) : (
                  <div className="row">
                    <input
                      type="text"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="sau emailul tău"
                      style={{ flex: '1 1 200px' }}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendLink()}
                    />
                    <button className="glassbtn" disabled={state === 'sending'} onClick={sendLink}>
                      {state === 'sending' ? 'Se trimite…' : 'Trimite-mi linkul'}
                    </button>
                  </div>
                )}
                {state === 'err' && <p className="note">Nu a mers. Verifică adresa de email și încearcă din nou.</p>}
                {state === 'temp' && <p className="note">Adresele de email temporare nu sunt acceptate. Folosește adresa ta obișnuită, ca să-ți poți recupera progresul oricând.</p>}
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
    </>
  )
}
