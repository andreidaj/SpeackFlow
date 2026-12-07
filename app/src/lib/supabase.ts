import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Legătura cu Supabase. Valorile vin din fișierul `.env.local` (vezi `.env.example`).
 * Fără ele aplicația merge doar „fără cont”, cu conținutul inclus în ea.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
