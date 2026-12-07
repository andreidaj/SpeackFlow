// Publică lecțiile verificate de un om, ca să apară în aplicație.
//   npm run publish -- a1-3 a1-4      publică doar lecțiile date
//   npm run publish -- --toate         publică toate lecțiile care așteaptă verificare
//   npm run publish -- --lista         arată ce așteaptă verificare
import { db } from './lib.mjs'

const sb = db()
const args = process.argv.slice(2)
if (!args.length || args[0] === '--lista') {
  const { data, error } = await sb.from('lessons').select('id,title,status,reviewer_note').neq('status', 'published').order('id')
  if (error) throw error
  if (!data.length) console.log('Nicio lecție nu așteaptă verificare.')
  for (const l of data) console.log(`${l.id.padEnd(6)} ${l.status.padEnd(13)} ${l.title}${l.reviewer_note ? '  · ' + l.reviewer_note : ''}`)
  process.exit(0)
}
let q = sb.from('lessons').update({ status: 'published', updated_at: new Date().toISOString() })
q = args[0] === '--toate' ? q.eq('status', 'needs_review') : q.in('id', args)
const { data, error } = await q.select('id')
if (error) throw error
console.log(`Publicate: ${data.map((x) => x.id).join(', ') || 'niciuna'}.`)
