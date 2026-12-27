'use server'
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sql, requireAdmin, log, mail } from './core'
import { seal, open, cleanRepo, dispatch } from './github'
const done = () => revalidatePath('/', 'layout')
export async function invite(f) {
  const by = await requireAdmin(), email = String(f.get('email')).trim().toLowerCase()
  const plan = +f.get('plan') || null, backend = +f.get('backend') || null
  const [u] = await sql`insert into users(email, plan_id, backend_id) values(${email}, ${plan},
    (select id from backends b where b.id=${backend} and (select count(*) from users where backend_id=b.id) < b.max_users)) on conflict do nothing returning id`
  if (u) { await log(u.id, 'invited', { by }); await mail(email, 'You are invited to Frame AI', { title: 'You are invited!', text: `Your studio is waiting. Sign in with this Google account: ${email}`, button: 'Open my studio' }) }
  done()
}
export async function toggleUser(f) {
  const by = await requireAdmin(), id = +f.get('id')
  const [u] = await sql`update users set appeal_at = null, status = case when status<>'blocked' then 'blocked' when google_sub is null then 'invited' else 'active' end where id=${id} returning email,status`
  await log(id, u.status === 'blocked' ? 'blocked' : 'unblocked', { by })
  await mail(u.email, 'Frame AI account update', u.status === 'blocked'
    ? { tone: 'bad', title: 'Your account is blocked', text: 'You cannot use Frame AI for now. You can ask to be unblocked from the Request access page.', button: 'Ask to be unblocked', path: '/?access' }
    : { tone: 'good', title: 'Welcome back', text: 'Your account has been restored.', button: 'Open my studio' })
  done()
}
export async function assign(f) {
  const by = await requireAdmin(), id = +f.get('id'), b = +f.get('backend') || null
  if (b && !(await sql`select 1 from backends where id=${b} and max_users > (select count(*) from users where backend_id=${b} and id<>${id})`).length) return
  const [u] = await sql`update users set backend_id=${b} where id=${id} returning email`
  await log(id, 'backend_assigned', { by, backend: b })
  if (b) await mail(u.email, 'Your Frame AI backend is ready', { tone: 'good', title: 'Your backend is ready', text: 'A backend has been assigned to you. You can make videos now.', button: 'Make my first video' })
  done()
}
export async function notify(f) {
  const by = await requireAdmin(), id = +f.get('id') || null, kind = f.get('kind') === 'warning' ? 'warning' : 'info', body = String(f.get('body')).trim()
  if (!body) return
  await sql`insert into notices(user_id,kind,body) values(${id},${kind},${body})`
  if (id) { await log(id, kind, { by, body }); const [u] = await sql`select email from users where id=${id}`; if (kind === 'warning') await mail(u.email, 'Warning from Frame AI', { tone: 'warn', title: 'A warning from the admin', text: 'Please read this message.', quote: body, button: 'Open Frame AI' }) }
  done()
}
export async function removeNotice(f) { await requireAdmin(); await sql`delete from notices where id=${+f.get('id')}`; done() }
export async function addBackend(_, f) {
  await requireAdmin()
  const key = crypto.randomBytes(32).toString('hex'), hash = crypto.createHash('sha256').update(key).digest('hex')
  const token = String(f.get('token') || '').trim()
  await sql`insert into backends(name,github_repo,social_repo,key_hash,github_token) values(${String(f.get('name'))},${cleanRepo(f.get('repo'))},${cleanRepo(f.get('social')) || null},${hash},${token ? seal(token) : null})`
  done(); return key
}
export async function saveGithub(f) {
  await requireAdmin()
  const token = String(f.get('token') || '').trim()
  // an empty token box keeps the saved token
  await sql`update backends set github_repo=${cleanRepo(f.get('repo'))}, social_repo=${cleanRepo(f.get('social')) || null}, github_token=coalesce(${token ? seal(token) : null}, github_token) where id=${+f.get('id')}`
  done()
}
// id = one backend, null = all of them
async function start(id, what) {      // what: 'video' | 'upload' | undefined = both
  const rows = await sql`select b.id,b.name,b.github_repo,b.social_repo,b.github_token,b.blocked,
    exists(select 1 from users u where u.backend_id=b.id and u.status='active') ready
    from backends b where ${id}::int is null or b.id=${id} order by b.id`
  const results = await Promise.all(rows.map(async b => {
    let ok = false, note
    try {
      // same rule as the frontend's /api/gate, so we do not start runs that would be refused
      if (b.blocked) note = 'skipped: blocked'
      else if (!b.ready) note = 'skipped: no active user assigned'
      else if (!b.github_repo && !b.social_repo) note = 'skipped: repo not set'
      else {
        const token = b.github_token ? open(b.github_token) : process.env.GITHUB_TOKEN
        if (!token) note = 'skipped: GitHub token not set'
        else {
          // video and upload backends are started one by one: a problem in one does not stop the other
          const parts = []
          for (const [label, repo, file] of [['video', b.github_repo, 'frame-ai.yml'], ['upload', b.social_repo, 'social-upload.yml']]) {
            if (!repo || (what && what !== label)) continue
            try { await dispatch(cleanRepo(repo), token, file); parts.push(`${label}: started`); ok = true }
            catch (e) { parts.push(`${label}: ${e.message}`) }
          }
          note = parts.join(' | ') || `skipped: no ${what} repo`
        }
      }
    } catch (e) { note = 'failed: ' + e.message }
    await sql`update backends set last_run_note=${note}, last_run_at=now(), run_user=null where id=${b.id}`
    return { id: b.id, name: b.name, ok, note }
  }))
  done(); return results
}
export async function runAll() { await requireAdmin(); return start(null) }
export async function runOne(f) { await requireAdmin(); const id = +f.get('id'); if (id) await start(id, ['video', 'upload'].includes(f.get('what')) ? f.get('what') : undefined) }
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
  await mail(u.email, ok ? 'Frame AI access approved' : 'Frame AI access request', ok
    ? { tone: 'good', title: 'Your studio pass is approved', text: 'Sign in with the same Google account you used for the request.', button: 'Sign in' }
    : { tone: 'bad', title: 'Request not approved', text: 'You can send a new request after 24 hours.', quote: reason, button: 'View my request', path: '/?access' })
  done()
}
export async function setPlan(f) {
  const by = await requireAdmin(), id = +f.get('id'), plan = +f.get('plan') || null, expires = String(f.get('expires') || '') || null
  const bonus = Math.max(0, Math.floor(+f.get('bonus') || 0))
  await sql`update users set plan_id=${plan}, plan_expires=${expires}, bonus=${bonus} where id=${id}`
  await log(id, 'plan_changed', { by, plan, expires, bonus }); done()
}
export async function savePlanDef(f) {
  await requireAdmin()
  const id = +f.get('id') || null, name = String(f.get('name')).trim()
  const n = k => { const v = String(f.get(k) ?? '').trim(); return v === '' ? null : Math.max(0, Math.floor(+v) || 0) }
  if (!name) return
  const v = [n('daily_builds'), n('monthly_builds'), n('daily_adds'), n('daily_uploads'), n('max_minutes') || null]
  const hours = Math.max(1, n('support_hours') || 48)
  if (id) await sql`update plans set name=${name}, daily_builds=${v[0]}, monthly_builds=${v[1]}, daily_adds=${v[2]}, daily_uploads=${v[3]}, max_minutes=${v[4]}, support_hours=${hours} where id=${id}`
  else await sql`insert into plans(name,daily_builds,monthly_builds,daily_adds,daily_uploads,max_minutes,support_hours) values(${name},${v[0]},${v[1]},${v[2]},${v[3]},${v[4]},${hours}) on conflict do nothing`
  done()
}
export async function defaultPlan(f) { await requireAdmin(); await sql`update plans set is_default = (id=${+f.get('id')})`; done() }
export async function setCapacity(f) { await requireAdmin(); await sql`update backends set max_users=${Math.max(1, Math.floor(+f.get('max') || 1))} where id=${+f.get('id')}`; done() }
export async function solveTicket(f) {
  const by = await requireAdmin(), id = +f.get('id'), reply = String(f.get('reply') || '').trim()
  const [t] = await sql`update tickets set status='solved', solved_at=now(), reply=${reply || null} where id=${id} and status='open' returning user_id, message`
  if (!t) return
  const [u] = await sql`select email from users where id=${t.user_id}`
  const sent = await mail(u.email, `Frame AI: problem #${id} solved`, { tone: 'good', title: `Problem #${id} is solved`, text: `Your report: ${t.message.slice(0, 300)}`, quote: reply, button: 'Open Frame AI' })
  // also shown inside the app, so the user knows even if the email does not arrive
  await sql`insert into notices(user_id,kind,body) values(${t.user_id},'info',${`Problem #${id} is solved. ${reply}`.slice(0, 500)})`
  await log(t.user_id, 'ticket_solved', { by, ticket: id, mailed: sent }); done()
}
// Removes the backend from the panel only. Its users stay (without a backend); the GitHub repo is not touched.
export async function deleteBackend(f) {
  const by = await requireAdmin(), id = +f.get('id')
  const freed = await sql`update users set backend_id=null where backend_id=${id} returning id`
  await sql`delete from backends where id=${id}`
  for (const u of freed) await log(u.id, 'backend_deleted', { by, backend: id })
  done()
}
