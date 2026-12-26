import 'server-only'
import crypto from 'node:crypto'

// The frontend saves each user's Google refresh token sealed with this key (api/_session.js).
function unseal(blob) {
  const s = process.env.SESSION_SECRET || process.env.GOOGLE_CLIENT_SECRET
  if (!s) throw new Error('GOOGLE_CLIENT_SECRET (or SESSION_SECRET) missing')
  const b = Buffer.from(blob, 'base64url')
  const d = crypto.createDecipheriv('aes-256-gcm', crypto.createHash('sha256').update('frame-ai-session:' + s).digest(), b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')
}

// Read-only helpers. Only files inside "Frame AI/Logs" are ever listed or opened.
export async function userLogs(sealed, pick) {
  const t = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', cache: 'no-store',
    body: new URLSearchParams({ refresh_token: unseal(sealed), client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, grant_type: 'refresh_token' }) }).then(r => r.json())
  if (!t.access_token) throw new Error(t.error === 'invalid_grant' ? 'User must sign in to the frontend again' : t.error_description || t.error || 'Google refused')
  const get = async url => {
    const r = await fetch('https://www.googleapis.com/drive/v3/files' + url, { headers: { Authorization: `Bearer ${t.access_token}` }, cache: 'no-store' })
    if (!r.ok) throw new Error(`Drive ${r.status}`)
    return r
  }
  const list = async (q, extra = '') => (await (await get(`?q=${encodeURIComponent(q + ' and trashed=false')}&fields=files(id,name)${extra}`)).json()).files || []
  const folder = "mimeType='application/vnd.google-apps.folder'"
  const [root] = await list(`name='Frame AI' and ${folder}`)
  const [dir] = root ? await list(`name='Logs' and '${root.id}' in parents and ${folder}`) : []
  const files = dir ? await list(`'${dir.id}' in parents`, '&orderBy=name%20desc&pageSize=30') : []
  const chosen = files.find(f => f.id === pick) || files[0]
  return { files, chosen, text: chosen ? await (await get(`/${chosen.id}?alt=media`)).text() : '' }
}
