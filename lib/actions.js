'use server'
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sql, requireAdmin, log, mail } from './core'
import { seal, open, cleanRepo, dispatch } from './github'
const done = () => revalidatePath('/', 'layout')
export async function invite(f) {
  const by = await requireAdmin(), email = String(f.get('email')).trim().toLowerCase()
  const [u] = await sql`insert into users(email) values(${email}) on conflict do nothing returning id`
  if (u) { await log(u.id, 'invited', { by }); await mail(email, 'You are invited to Frame AI', `Sign in with this Google account: ${process.env.FRAME_URL}`) }
  done()
}
export async function toggleUser(f) {
  const by = await requireAdmin(), id = +f.get('id')
  const [u] = await sql`update users set status = case when status<>'blocked' then 'blocked' when google_sub is null then 'invited' else 'active' end where id=${id} returning email,status`
  await log(id, u.status === 'blocked' ? 'blocked' : 'unblocked', { by })
  await mail(u.email, 'Frame AI account update', u.status === 'blocked' ? 'Your account has been blocked. Contact the admin.' : 'Your account has been restored.')
  done()
}
export async function assign(f) {
  const by = await requireAdmin(), id = +f.get('id'), b = +f.get('backend') || null
  if (b && (await sql`select 1 from users where backend_id=${b} and id<>${id}`).length) return
  const [u] = await sql`update users set backend_id=${b} where id=${id} returning email`
  await log(id, 'backend_assigned', { by, backend: b })
  if (b) await mail(u.email, 'Your Frame AI backend is ready', `A backend has been assigned to you: ${process.env.FRAME_URL}`)
  done()
}
export async function notify(f) {
  const by = await requireAdmin(), id = +f.get('id') || null, kind = f.get('kind') === 'warning' ? 'warning' : 'info', body = String(f.get('body')).trim()
  if (!body) return
  await sql`insert into notices(user_id,kind,body) values(${id},${kind},${body})`
  if (id) { await log(id, kind, { by, body }); const [u] = await sql`select email from users where id=${id}`; if (kind === 'warning') await mail(u.email, 'Warning from Frame AI', body) }
  done()
}
export async function removeNotice(f) { await requireAdmin(); await sql`delete from notices where id=${+f.get('id')}`; done() }
export async function addBackend(_, f) {
  await requireAdmin()
  const key = crypto.randomBytes(32).toString('hex'), hash = crypto.createHash('sha256').update(key).digest('hex')
  const token = String(f.get('token') || '').trim()
  await sql`insert into backends(name,github_repo,key_hash,github_token) values(${String(f.get('name'))},${cleanRepo(f.get('repo'))},${hash},${token ? seal(token) : null})`
  done(); return key
}
export async function saveGithub(f) {
  await requireAdmin()
  const token = String(f.get('token') || '').trim()
  // an empty token box keeps the saved token
  await sql`update backends set github_repo=${cleanRepo(f.get('repo'))}, github_token=coalesce(${token ? seal(token) : null}, github_token) where id=${+f.get('id')}`
  done()
}
// id = one backend, null = all of them
async function start(id) {
  const rows = await sql`select b.id,b.name,b.github_repo,b.github_token,b.blocked,
    exists(select 1 from users u where u.backend_id=b.id and u.status='active') ready
    from backends b where ${id}::int is null or b.id=${id} order by b.id`
  const results = await Promise.all(rows.map(async b => {
    let ok = false, note
    try {
      // same rule as the frontend's /api/gate, so we do not start runs that would be refused
      if (b.blocked) note = 'skipped: blocked'
      else if (!b.ready) note = 'skipped: no active user assigned'
      else if (!b.github_repo) note = 'skipped: repo not set'
      else {
        const token = b.github_token ? open(b.github_token) : process.env.GITHUB_TOKEN
        if (!token) note = 'skipped: GitHub token not set'
        else { note = await dispatch(cleanRepo(b.github_repo), token); ok = true }
      }
    } catch (e) { note = 'failed: ' + e.message }
    await sql`update backends set last_run_note=${note}, last_run_at=now() where id=${b.id}`
    return { id: b.id, name: b.name, ok, note }
  }))
  done(); return results
}
export async function runAll() { await requireAdmin(); return start(null) }
export async function runOne(f) { await requireAdmin(); const id = +f.get('id'); if (id) await start(id) }
export async function toggleBackend(f) { await requireAdmin(); await sql`update backends set blocked = not blocked where id=${+f.get('id')}`; done() }
export async function openVideo(f) {
  const by = await requireAdmin()
  const [v] = await sql`select v.* from videos v join users u on u.id=v.user_id where v.id=${+f.get('id')} and u.consent_at is not null`
  if (!v?.url?.startsWith('https://')) return
  await log(v.user_id, 'admin_viewed_video', { by, video: v.title }); redirect(v.url)
}
export async function flag(f) { await requireAdmin(); await sql`update videos set flagged = not flagged where id=${+f.get('id')}`; done() }
export async function decide(f) {
  const by = await requireAdmin(), id = +f.get('id'), ok = f.get('ok') === '1', reason = ok ? null : String(f.get('reason') || '').trim()
  const [u] = await sql`update users set status=${ok ? 'invited' : 'rejected'}, reject_reason=${reason} where id=${id} and status in ('requested','rejected') returning email`
  if (!u) return
  await log(id, ok ? 'approved' : 'rejected', { by, reason })
  await mail(u.email, ok ? 'Frame AI access approved' : 'Frame AI access request', ok ? `You are approved. Sign in: ${process.env.FRAME_URL}` : `Your request was not approved. ${reason}`)
  done()
}
