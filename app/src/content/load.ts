import { supabase } from '../lib/supabase'
import { BUNDLED, fromRaw, setContent, type RawContent } from '.'
import type { Lesson } from './types'

/**
 * Încarcă conținutul din baza de date (tabelele `content` și `lessons`, doar lecțiile publicate).
 * Dacă baza de date nu e configurată sau nu răspunde în 6 secunde, folosește conținutul inclus în aplicație.
 */
export async function loadContent() {
  if (!supabase) return
  const sb = supabase
  try {
    const timeout = new Promise<never>((_, r) => setTimeout(() => r(new Error('timeout')), 6000))
    const [c, l] = await Promise.race([Promise.all([sb.from('content').select('key,data'), sb.from('lessons').select('id,lesson')]), timeout])
    if (c.error || l.error) throw c.error || l.error
    const raw: RawContent = { ...BUNDLED }
    for (const row of c.data || []) raw[row.key] = row.data
    const lessons = (l.data || []).map((r) => ({ ...(r.lesson as Lesson), id: r.id }))
    setContent(fromRaw(raw, lessons))
  } catch {
    /* rămâne conținutul inclus */
  }
}
