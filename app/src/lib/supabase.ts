import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Legătura cu Supabase. Valorile vin din fișierul `.env.local` (vezi `.env.example`).
 * Fără ele aplicația merge doar „fără cont”, cu conținutul inclus în ea.
 */
const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
// o adresă relativă (ex. „/sb” în modul telefon) e pe același server cu aplicația
const url = rawUrl?.startsWith('/') ? location.origin + rawUrl : rawUrl
// cheia publică: „publishable” (proiectele noi) sau „anon” (Supabase local din Docker)
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
