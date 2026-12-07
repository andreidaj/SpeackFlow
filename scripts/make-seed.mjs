// Scrie supabase/seed.sql din folderul continut/: baza de date locală (Docker) pornește cu tot conținutul.
// Rulează după ce schimbi ceva în continut/:  node scripts/make-seed.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { ROOT, contentFiles, readJSON } from './lib.mjs'

const q = (v) => "'" + String(v).replace(/'/g, "''") + "'"
const j = (v) => q(JSON.stringify(v)) + '::jsonb'
const out = ['-- Generat de scripts/make-seed.mjs din continut/. Nu-l modifica de mână.', '']
for (const key of contentFiles()) out.push(`insert into public.content (key, data) values (${q(key)}, ${j(readJSON(key))}) on conflict (key) do update set data = excluded.data;`)
const cat = Object.fromEntries(readJSON('catalog-lectii').map((t) => [t.id, t]))
const lesson = (l, status, source) =>
  `insert into public.lessons (id, level, title, grammar, lesson, status, source) values (${q(l.id)}, ${q(l.lv)}, ${q(l.title)}, ${q(cat[l.id]?.gramatica ?? l.gram.name)}, ${j(l)}, ${q(status)}, ${q(source)}) on conflict (id) do nothing;`
for (const l of readJSON('lectii-scrise')) out.push(lesson(l, 'published', 'manual'))
const gen = new URL('continut/lectii-generate/', ROOT)
if (existsSync(gen))
  for (const f of readdirSync(gen).filter((x) => x.endsWith('.json'))) out.push(lesson(JSON.parse(readFileSync(new URL(f, gen), 'utf8')), 'needs_review', 'claude'))
writeFileSync(new URL('supabase/seed.sql', ROOT), out.join('\n') + '\n')
console.log(`supabase/seed.sql: ${out.length - 2} rânduri.`)
