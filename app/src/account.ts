import TEMP from '../../supabase/domenii-email-temporare.json'
import { supabase } from './lib/supabase'
import { getAccount, getS, replaceState, setAccount } from './state/store'
import { setXPHook } from './state/logic'
import type { State } from './state/types'
import { weekKey } from './lib/util'

const KEY = 'speakflow-mode'
const remember = (v: string | null) => {
  try {
    if (v) sessionStorage.setItem(KEY, v)
    else sessionStorage.removeItem(KEY)
  } catch {
    /* nimic */
  }
}

/** Există conturi (Supabase e configurat)? */
export const accountsOn = () => !!supabase

/** Intră fără cont: progresul rămâne doar în acest browser. */
export function enterLocal() {
  setXPHook(null)
  setAccount({ mode: 'local', uid: null, name: '' })
  remember('local')
}

/** Adresă de email temporară („de unică folosință”)? Aceeași listă e blocată și în baza de date. */
export function isDisposable(email: string) {
  const d = email.trim().toLowerCase().split('@')[1] || ''
  return (TEMP as string[]).some((x) => d === x || d.endsWith('.' + x))
}

/** Mesaj în română pentru erorile de autentificare. */
export function authMsg(e: unknown): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const x = e as any
  const code = String(x?.code || x?.message || '')
  if (code.includes('disposable_email')) return 'Adresele de email temporare nu sunt acceptate. Folosește adresa ta obișnuită.'
  if (code.includes('invalid_credentials') || code.includes('Invalid login')) return 'Emailul sau parola nu sunt corecte.'
  if (code.includes('email_not_confirmed') || code.includes('not confirmed')) return 'Contul nu e confirmat încă. Deschide emailul de confirmare pe care ți l-am trimis (verifică și Spam).'
  if (code.includes('user_already_exists') || code.includes('already registered') || code === 'exists') return 'Există deja un cont cu acest email. Intră cu parola sau folosește „Am uitat parola”.'
  if (code.includes('weak_password') || code.includes('Password should')) return 'Parola e prea slabă. Folosește cel puțin 8 caractere, cu litere și cifre.'
  if (code.includes('rate_limit') || code.includes('security purposes')) return 'Prea multe încercări. Așteaptă un minut și încearcă din nou.'
  if (code.includes('email_address_invalid') || code === 'bad_email') return 'Adresa de email nu pare corectă.'
  if (code === 'short') return 'Parola trebuie să aibă cel puțin 8 caractere.'
  if (code === 'mismatch') return 'Cele două parole nu sunt la fel.'
  return 'Nu a mers. Verifică datele și încearcă din nou.'
}

const okEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email.trim())
const checkEmail = (email: string) => {
  if (!supabase) throw new Error('no_accounts')
  if (!okEmail(email)) throw new Error('bad_email')
  if (isDisposable(email)) throw new Error('disposable_email')
}

/** Cont nou: email + parolă. Contul pornește după ce apeși linkul de confirmare primit pe email.
 *  Întoarce „confirm” când trebuie confirmat emailul sau „in” dacă a intrat direct. */
export async function signUp(name: string, email: string, password: string): Promise<'confirm' | 'in'> {
  checkEmail(email)
  if (password.length < 8) throw new Error('short')
  const { data, error } = await supabase!.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: location.origin + '/', data: { full_name: name.trim() } },
  })
  if (error) throw error
  // Supabase nu spune direct că emailul există deja (ca să nu dezvăluie conturi): îl recunoaștem după lista goală de identități.
  if (data.user && !data.session && data.user.identities?.length === 0) throw new Error('exists')
  if (data.session?.user) {
    await enterCloud(data.session.user.id, name.trim() || email.split('@')[0])
    return 'in'
  }
  return 'confirm'
}

/** Intrare cu email + parolă. */
export async function signIn(email: string, password: string) {
  checkEmail(email)
  const { data, error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw error
  const u = data.user
  await enterCloud(u.id, (u.user_metadata?.full_name as string) || (u.email || '').split('@')[0])
}

/** Trimite din nou emailul de confirmare. */
export async function resendConfirm(email: string) {
  checkEmail(email)
  const { error } = await supabase!.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: location.origin + '/' } })
  if (error) throw error
}

/** „Am uitat parola”: trimite un link care deschide pagina de parolă nouă. */
export async function forgotPassword(email: string) {
  checkEmail(email)
  const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + '/parola-noua' })
  if (error) throw error
}

/** Setează parola nouă (după linkul din email, când ești deja autentificat de link). */
export async function setNewPassword(password: string) {
  if (!supabase) throw new Error('no_accounts')
  if (password.length < 8) throw new Error('short')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

export async function signInGoogle() {
  if (!supabase) throw new Error('no_accounts')
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } })
  if (error) throw error
}

/** După autentificare: încarcă progresul din cont și pornește salvarea automată. */
let entering: { uid: string; p: Promise<void> } | null = null
function enterCloud(uid: string, fallbackName: string): Promise<void> {
  const cur = getAccount()
  if (cur.mode === 'cloud' && cur.uid === uid) return Promise.resolve()
  if (entering?.uid === uid) return entering.p
  const p = enterCloudNow(uid, fallbackName).finally(() => {
    if (entering?.p === p) entering = null
  })
  entering = { uid, p }
  return p
}
async function enterCloudNow(uid: string, fallbackName: string) {
  const sb = supabase!
  const [st, pr] = await Promise.all([
    sb.from('user_state').select('state').eq('user_id', uid).maybeSingle(),
    sb.from('profiles').select('name').eq('id', uid).maybeSingle(),
  ])
  if (st.error) throw st.error
  const name = (pr.data?.name as string) || fallbackName
  let t: ReturnType<typeof setTimeout> | undefined
  const pushLeague = () => {
    clearTimeout(t)
    t = setTimeout(() => {
      const w = weekKey(),
        S = getS()
      sb.from('league')
        .upsert({ user_id: uid, week: w, xp: S.xpw[w] || 0, level: S.level || 'A1', updated_at: new Date().toISOString() })
        .then(
          () => {},
          () => {},
        )
    }, 2500)
  }
  const saver = async (s: State) => {
    const { error } = await sb.from('user_state').upsert({ user_id: uid, state: s, updated_at: new Date().toISOString() })
    if (error) throw error
    pushLeague()
  }
  if (st.data) replaceState(st.data.state as Partial<State>)
  setAccount({ mode: 'cloud', uid, name }, saver)
  // Prima intrare: progresul făcut fără cont pe acest dispozitiv trece în cont.
  if (!st.data && getS().level) await saver(getS()).catch(() => {})
  remember('cloud')

  setXPHook(pushLeague)
  pushLeague()
}

export async function logout() {
  const wasCloud = getAccount().mode === 'cloud'
  setXPHook(null)
  remember(null)
  if (supabase && (await supabase.auth.getSession()).data.session) await supabase.auth.signOut().catch(() => {})
  setAccount({ mode: null, uid: null, name: '' })
  // Pe un dispozitiv folosit de mai mulți, progresul din cont nu rămâne în browser după ieșire.
  if (wasCloud) replaceState(null)
}

/** La pornire: sesiunea din cont (inclusiv după linkul din email sau Google) sau alegerea „fără cont”. */
export async function restore() {
  if (supabase) {
    // intrarea în cont din alt loc (link de confirmare, Google, alt tab): pornim contul
    supabase.auth.onAuthStateChange((ev, session) => {
      if ((ev === 'SIGNED_IN' || ev === 'PASSWORD_RECOVERY') && session?.user) {
        const u2 = session.user
        setTimeout(() => enterCloud(u2.id, (u2.user_metadata?.full_name as string) || (u2.email || '').split('@')[0]).catch(() => {}), 0)
      }
    })
    const { data } = await supabase.auth.getSession()
    const u = data.session?.user
    if (u) {
      try {
        await enterCloud(u.id, (u.user_metadata?.full_name as string) || (u.email || '').split('@')[0])
        return
      } catch {
        /* nu am putut încărca din cont: continuăm fără */
      }
    }
  }
  let was: string | null = null
  try {
    was = sessionStorage.getItem(KEY)
  } catch {
    /* nimic */
  }
  if (was === 'local') enterLocal()
}

export interface LeagueRow {
  id: string
  name: string
  lv: string
  xp: number
}
/** Clasamentul săptămânii (doar cu cont). */
export async function leagueRows(week: string): Promise<LeagueRow[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('league_week', { p_week: week })
  if (error) throw error
  return (data as { user_id: string; name: string; level: string; xp: number }[]).map((r) => ({ id: r.user_id, name: r.name, lv: r.level, xp: r.xp }))
}

/** Șterge contul și toate datele lui (cerință GDPR). Ștergerea propriu-zisă o face funcția de pe server. */
export async function deleteAccount() {
  if (!supabase) return
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' })
  if (error) throw error
  await logout()
}
