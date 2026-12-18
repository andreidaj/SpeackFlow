import { useSyncExternalStore } from 'react'
import { BLANK, type State } from './types'
import { t } from '../lib/i18n'

const KEY = 'speakflow-state'

/** Cine folosește aplicația: fără cont (doar pe dispozitiv) sau cu cont (salvat în baza de date). */
export interface Account {
  mode: 'local' | 'cloud' | null
  uid: string | null
  name: string
}

let S: State = loadLocal()
let account: Account = { mode: null, uid: null, name: '' }
let syncMsg = ''
let version = 0
const listeners = new Set<() => void>()
const emit = () => {
  version++
  listeners.forEach((l) => l())
}

function loadLocal(): State {
  try {
    return { ...BLANK(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return BLANK()
  }
}

/** Funcția care salvează în cont; o setează partea de Supabase după autentificare. */
type Saver = (s: State) => Promise<void>
let remote: Saver | null = null
let tmr: ReturnType<typeof setTimeout> | undefined
let busy = false,
  again = false

async function flush() {
  if (!remote) return
  if (busy) {
    again = true
    return
  }
  busy = true
  try {
    await remote(JSON.parse(JSON.stringify(S)))
    setSyncMsg('')
  } catch {
    setSyncMsg(t('Nu am putut salva în cont acum. Progresul rămâne pe acest dispozitiv și încerc din nou la următoarea salvare.'))
  }
  busy = false
  if (again) {
    again = false
    flush()
  }
}

export const getS = () => S
export const getAccount = () => account
export const getSyncMsg = () => syncMsg
function setSyncMsg(m: string) {
  if (m !== syncMsg) {
    syncMsg = m
    emit()
  }
}

/** Salvează progresul: în browser imediat, în cont după 0,7 secunde. */
export function save() {
  S.sessions = S.sessions.slice(-300)
  S.mist = S.mist.slice(-300)
  S.articles = S.articles.slice(-100)
  try {
    localStorage.setItem(KEY, JSON.stringify(S))
  } catch {
    /* spațiu plin */
  }
  emit()
  if (remote) {
    clearTimeout(tmr)
    tmr = setTimeout(flush, 700)
  }
}

/** Modifică starea și o salvează. */
export function update(fn: (s: State) => void) {
  fn(S)
  save()
}

export function replaceState(next: Partial<State> | null) {
  S = { ...BLANK(), ...(next || {}) }
  save()
}

export function setAccount(a: Account, saver: Saver | null = null) {
  account = a
  remote = saver
  emit()
}

/** Re-desenează componenta când se schimbă starea; întoarce starea curentă. */
export function useApp() {
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => version,
  )
  return { S, account, syncMsg }
}

export const ready = () => !!(account.mode && S.level && S.mins)
