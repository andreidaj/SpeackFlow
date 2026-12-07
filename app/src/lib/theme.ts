/** Temele de culoare. Culorile sunt în styles.css, în blocurile [data-palette=…]. */
export const PALETTES = [
  { id: 'aurora', name: 'Aurora', desc: 'Noapte bleumarin, cyan, lime și coral', bg: '#0b1026', dots: ['#22d3ee', '#a3e635', '#fb7185', '#818cf8'] },
  { id: 'apus', name: 'Apus', desc: 'Prună închis, roz, portocaliu și galben', bg: '#170b1f', dots: ['#f472b6', '#fb923c', '#facc15', '#a78bfa'] },
  { id: 'clasic', name: 'Clasic', desc: 'Culorile de la început; urmează tema telefonului', bg: '#070b1f', dots: ['#7b4dff', '#2f6bff', '#e0338a', '#ffc93c'] },
] as const
export type PaletteId = (typeof PALETTES)[number]['id']
const KEY = 'speakflow-palette'
export const DEFAULT_PALETTE: PaletteId = 'aurora'

export function getPalette(): PaletteId {
  try {
    const v = localStorage.getItem(KEY)
    if (PALETTES.some((p) => p.id === v)) return v as PaletteId
  } catch {
    /* fără localStorage */
  }
  return DEFAULT_PALETTE
}

export function applyPalette(id: PaletteId = getPalette()) {
  document.documentElement.dataset.palette = id
  const p = PALETTES.find((x) => x.id === id)!
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.bg)
}

export function setPalette(id: PaletteId) {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* fără localStorage */
  }
  applyPalette(id)
}
