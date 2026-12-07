import { replaceState, setAccount } from './state/store'
import { setXPHook } from './state/logic'

const KEY = 'speakflow-mode'

/** Intră fără cont: progresul rămâne doar în acest browser. */
export function enterLocal() {
  setAccount({ mode: 'local', uid: null, name: '' })
  try {
    sessionStorage.setItem(KEY, 'local')
  } catch {
    /* nimic */
  }
}

export async function logout() {
  setXPHook(null)
  setAccount({ mode: null, uid: null, name: '' })
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* nimic */
  }
}

/** La pornire: refolosește alegerea din sesiunea curentă a browserului. */
export async function restore() {
  let was: string | null = null
  try {
    was = sessionStorage.getItem(KEY)
  } catch {
    /* nimic */
  }
  if (was === 'local') enterLocal()
}

export { replaceState }

export interface LeagueRow {
  id: string
  name: string
  lv: string
  xp: number
}
/** Clasamentul săptămânii (doar cu cont). */
export async function leagueRows(_week: string): Promise<LeagueRow[]> {
  void _week
  return []
}
