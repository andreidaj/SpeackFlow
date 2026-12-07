import { readFileSync, readdirSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

export const ROOT = new URL('../', import.meta.url)
export const readJSON = (name) => JSON.parse(readFileSync(new URL(`continut/${name}.json`, ROOT), 'utf8'))
export const contentFiles = () =>
  readdirSync(new URL('continut/', ROOT))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''))

export function db() {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Lipsesc SUPABASE_URL și SUPABASE_SERVICE_ROLE_KEY în scripts/.env (vezi .env.example).')
    process.exit(1)
  }
  return createClient(url, key, { auth: { persistSession: false } })
}
