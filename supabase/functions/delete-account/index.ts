// Șterge contul utilizatorului și, prin „on delete cascade”, tot progresul lui (GDPR).
import { admin, cors, json, userOf } from '../_shared/http.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const user = await userOf(req)
  if (!user) return json({ code: 'auth' }, 401)
  const { error } = await admin().auth.admin.deleteUser(user.id)
  if (error) return json({ code: 'error' }, 500)
  return json({ ok: true })
})
