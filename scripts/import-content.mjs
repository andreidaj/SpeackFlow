// Pasul 5: copiază conținutul din folderul continut/ în baza de date.
//  - fiecare fișier JSON devine un rând în tabelul `content` (cheia = numele fișierului);
//  - lecțiile scrise de mână (lectii-scrise.json) intră în tabelul `lessons`, publicate.
// Se poate rula de oricâte ori: actualizează ce există deja.
import { contentFiles, db, readJSON } from './lib.mjs'

const sb = db()
const now = new Date().toISOString()

const files = contentFiles()
const rows = files.map((key) => ({ key, data: readJSON(key), updated_at: now }))
const { error: e1 } = await sb.from('content').upsert(rows)
if (e1) throw e1
console.log(`Conținut: ${rows.length} fișiere importate (${files.join(', ')}).`)

const catalog = Object.fromEntries(readJSON('catalog-lectii').map((t) => [t.id, t]))
const written = readJSON('lectii-scrise')
const lessons = written.map((l) => ({
  id: l.id,
  level: l.lv,
  title: l.title,
  grammar: catalog[l.id]?.gramatica ?? l.gram.name,
  lesson: l,
  status: 'published',
  source: 'manual',
  updated_at: now,
}))
const { error: e2 } = await sb.from('lessons').upsert(lessons)
if (e2) throw e2
console.log(`Lecții: ${lessons.length} lecții scrise de mână, publicate.`)

// Lecțiile generate cu Claude (continut/lectii-generate/), inclusiv corecturile făcute în fișiere.
// Statusul din baza de date se păstrează; lecțiile noi intră „needs_review”.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { ROOT } from './lib.mjs'
const genDir = new URL('continut/lectii-generate/', ROOT)
if (existsSync(genDir)) {
  const gen = readdirSync(genDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, genDir), 'utf8')))
  const { data: cur, error: e3 } = await sb.from('lessons').select('id,status')
  if (e3) throw e3
  const st = Object.fromEntries(cur.map((r) => [r.id, r.status]))
  const rowsG = gen.map((l) => ({ id: l.id, level: l.lv, title: l.title, grammar: catalog[l.id]?.gramatica ?? l.gram.name, lesson: l, status: st[l.id] ?? 'needs_review', source: 'claude', updated_at: now }))
  if (rowsG.length) {
    const { error: e4 } = await sb.from('lessons').upsert(rowsG)
    if (e4) throw e4
  }
  console.log(`Lecții generate: ${rowsG.length} actualizate din fișiere.`)
}
