import { getAccount, getS } from './state/store'

/** Unde trebuie să ajungă utilizatorul acum: autentificare, pașii de pornire sau Acasă. */
export function firstRoute() {
  const S = getS()
  if (!getAccount().mode) return '/intra'
  if (!S.level && !S.langs) return '/start/limba'
  if (!S.level) return '/start/nivel'
  if (!S.mins) return '/start/minute'
  if (!S.intAsked) return '/start/interese'
  return '/'
}
