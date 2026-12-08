import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authMsg, setNewPassword } from '../account'
import { useApp } from '../state/store'
import { firstRoute } from '../routes'
import { usePaint } from '../ui/common'

/** Pagina din linkul „Am uitat parola”: alegi o parolă nouă. */
export function NewPassword() {
  usePaint('var(--p1)')
  const nav = useNavigate()
  const { account } = useApp()
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const ready = account.mode === 'cloud'

  const save = async () => {
    setErr('')
    if (a !== b) return setErr(authMsg({ code: 'mismatch' }))
    setBusy(true)
    try {
      await setNewPassword(a)
      setDone(true)
    } catch (e) {
      setErr(authMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card" style={{ maxWidth: 520, margin: '40px auto' }}>
      <span className="tag">Cont</span>
      <h1 className="mega sm">Parolă nouă</h1>
      {done ? (
        <>
          <p className="authinfo">Gata, parola e schimbată. De acum intri cu parola nouă.</p>
          <div className="row">
            <button className="go" onClick={() => nav(firstRoute(), { replace: true })}>
              Continuă
            </button>
          </div>
        </>
      ) : !ready ? (
        <>
          <p className="sub">Se verifică linkul… Dacă pagina rămâne așa, linkul a expirat. Cere altul din „Am uitat parola”.</p>
          <div className="row">
            <button className="glassbtn" onClick={() => nav('/intra')}>
              Înapoi la intrare
            </button>
          </div>
        </>
      ) : (
        <form
          className="authform"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <label>
            Parola nouă
            <input type="password" autoComplete="new-password" required minLength={8} value={a} onChange={(e) => setA(e.target.value)} placeholder="cel puțin 8 caractere" />
          </label>
          <label>
            Scrie-o încă o dată
            <input type="password" autoComplete="new-password" required value={b} onChange={(e) => setB(e.target.value)} />
          </label>
          <button className="go wide" type="submit" disabled={busy}>
            {busy ? 'Așteaptă…' : 'Salvează parola'}
          </button>
          {err && (
            <p className="note autherr" role="alert">
              {err}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
