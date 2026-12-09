/** Limbile aplicației. `ui`: limba interfeței; `known`: limba ta; `learn`: limba pe care o înveți.
 *  Lista e gândită să primească limbi noi: o limbă devine disponibilă când are interfața tradusă
 *  (ui), explicațiile (known) sau conținutul de învățat (learn). */
export type LangCode = 'ro' | 'en' | 'es' | 'it' | 'de' | 'fr'
export interface LangInfo {
  code: LangCode
  /** numele în limba respectivă */
  name: string
  flag: string
  /** pentru voce: citirea și recunoașterea */
  voice: string
  ui: boolean
  known: boolean
  learn: boolean
}
export const LANGS: LangInfo[] = [
  { code: 'ro', name: 'Română', flag: '🇷🇴', voice: 'ro-RO', ui: true, known: true, learn: false },
  { code: 'en', name: 'English', flag: '🇬🇧', voice: 'en-US', ui: false, known: false, learn: true },
  { code: 'es', name: 'Español', flag: '🇪🇸', voice: 'es-ES', ui: false, known: false, learn: false },
  { code: 'it', name: 'Italiano', flag: '🇮🇹', voice: 'it-IT', ui: false, known: false, learn: false },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪', voice: 'de-DE', ui: false, known: false, learn: false },
  { code: 'fr', name: 'Français', flag: '🇫🇷', voice: 'fr-FR', ui: false, known: false, learn: false },
]
export const langOf = (c: string | undefined) => LANGS.find((l) => l.code === c)
export interface Langs {
  ui: LangCode
  known: LangCode
  learn: LangCode
}
export const DEFAULT_LANGS: Langs = { ui: 'ro', known: 'ro', learn: 'en' }
