import { createElement, Fragment, type ReactNode } from 'react'
import { getS } from '../state/store'
import en from '../i18n/en.json'

/** Textele interfeței sunt scrise în română și folosite drept cheie; celelalte limbi au un dicționar
 *  `romană → traducere`. Ce lipsește din dicționar rămâne în română. `{0}`, `{1}`… se înlocuiesc cu `a`. */
const DICT: Record<string, Record<string, string>> = { en }

export const uiLang = () => getS().langs?.ui ?? 'ro'

export function t(ro: string, a?: readonly unknown[]): string {
  const s = DICT[uiLang()]?.[ro] ?? ro
  return a ? s.replace(/\{(\d+)\}/g, (_, i) => String(a[+i] ?? '')) : s
}

/** Ca `t`, dar `a` poate conține și elemente (ex. `<b>{n}</b>`): întoarce o listă de noduri. */
export function tx(ro: string, a: readonly ReactNode[]): ReactNode {
  const s = DICT[uiLang()]?.[ro] ?? ro
  return s.split(/(\{\d+\})/).map((p, i) => {
    const m = p.match(/^\{(\d+)\}$/)
    return m ? createElement(Fragment, { key: i }, a[+m[1]]) : p
  })
}
