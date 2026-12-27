import 'server-only'
import crypto from 'node:crypto'

const WORKFLOW = 'frame-ai.yml'
const aesKey = () => {
  if (!process.env.TOKEN_KEY) throw new Error('TOKEN_KEY missing')
  return crypto.createHash('sha256').update('github-token:' + process.env.TOKEN_KEY).digest()
}

// Tokens are stored encrypted (AES-256-GCM), never as plain text.
export function seal(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', aesKey(), iv)
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64')
}
export function open(sealed) {
  const b = Buffer.from(sealed, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', aesKey(), b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')
}

// Accepts "owner/repo" or a full GitHub URL.
export const cleanRepo = v => String(v || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '')

// Same as pressing "Run workflow" on GitHub. Returns a short message; throws with the reason on failure.
export async function dispatch(repo, token, file = WORKFLOW) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('repo must be owner/repo')
  const call = async (path, init = {}) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, { ...init, cache: 'no-store', signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } })
    if (r.ok) return r
    const msg = (await r.json().catch(() => ({}))).message || r.statusText
    const hint = r.status === 401 ? 'token wrong or expired' : r.status === 403 ? 'token needs Actions: read and write' : r.status === 404 ? 'repo/workflow not found, or token cannot see it' : msg
    throw new Error(`${r.status}: ${hint}`)
  }
  const { workflow_runs } = await (await call(`/actions/workflows/${file}/runs?per_page=10`)).json()
  if (workflow_runs?.some(r => r.status !== 'completed')) throw new Error('already running')
  const { default_branch: ref } = await (await call('')).json()
  // GitHub switches off scheduled workflows in quiet repos; switch it back on before starting.
  const { state } = await (await call(`/actions/workflows/${file}`)).json()
  if (state === 'disabled_inactivity') await call(`/actions/workflows/${file}/enable`, { method: 'PUT' })
  await call(`/actions/workflows/${file}/dispatches`, { method: 'POST', body: JSON.stringify({ ref }) })
  return 'started'
}
