import { sql, requireAdmin, log } from '@/lib/core'
import { userLogs } from '@/lib/drive'
import Refresh from './Refresh'
export default async function Logs({ searchParams }) {
  const by = await requireAdmin()
  const q = await searchParams, id = +q.user || 0
  const users = await sql`select id,email,refresh_token,logs_consent_at from users where status in ('active','blocked') order by email`
  const u = users.find(x => x.id === id)
  let data, error
  if (u && !u.logs_consent_at) error = 'This user has not allowed log viewing yet (they see an "I agree" bar in the frontend).'
  else if (u && !u.refresh_token) error = 'This user has not signed in yet.'
  else if (u) {
    try {
      data = await userLogs(u.refresh_token, q.file)
      // one history entry per 10 minutes, not one per auto refresh
      if (!(await sql`select 1 from events where user_id=${id} and type='admin_viewed_logs' and at > now() - interval '10 minutes'`).length) await log(id, 'admin_viewed_logs', { by })
    } catch (e) { error = e.message }
  }
  return <><h1>Run logs</h1>
    <form><select name="user" defaultValue={id || ''} key={id}><option value="">Choose user</option>{users.map(x => <option key={x.id} value={x.id}>{x.email}</option>)}</select><button>Open</button></form>
    {error && <div className="card">{error}</div>}
    {data && <><Refresh /><div className="card">{data.files.length ? data.files.map(f => <div key={f.id}><a href={`/logs?user=${id}&file=${f.id}`}>{f.id === data.chosen.id ? '▶ ' : ''}{f.name}</a></div>) : 'No run logs yet.'}</div>
      {data.chosen && <pre className="card" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: '65vh', overflow: 'auto', fontSize: 13 }}>{data.text}</pre>}</>}
  </>
}
