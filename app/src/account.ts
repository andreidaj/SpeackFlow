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

/** Trimite pe email un link de intrare (fără parolă). */
/** Adresă de email temporară („de unică folosință”)? Aceeași listă e blocată și în baza de date. */
export function isDisposable(email: string) {
  const d = email.trim().toLowerCase().split('@')[1] || ''
  return (TEMP as string[]).some((x) => d === x || d.endsWith('.' + x))
}

export async function signInEmail(email: string) {
  if (!supabase) throw new Error('no_accounts')
  if (isDisposable(email)) throw new Error('disposable_email')
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + '/' } })
  if (error) throw new Error(error.message.includes('disposable_email') ? 'disposable_email' : error.message)
}

export async function signInGoogle() {
  if (!supabase) throw new Error('no_accounts')
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } })
  if (error) throw error
}

/** După autentificare: încarcă progresul din cont și pornește salvarea automată. */
async function enterCloud(uid: string, fallbackName: string) {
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
    supabase.auth.onAuthStateChange((ev, session) => {
      if (ev === 'SIGNED_IN' && session?.user) {
        const u2 = session.user
        enterCloud(u2.id, (u2.user_metadata?.full_name as string) || (u2.email || '').split('@')[0]).catch(() => {})
      }
    })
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
