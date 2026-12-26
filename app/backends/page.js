import { sql, requireAdmin } from '@/lib/core'
import { toggleBackend, saveGithub, runOne } from '@/lib/actions'
import Add from './Add'
import RunAll from './RunAll'
export default async function Backends() {
  await requireAdmin()
  const rows = await sql`select u.id user_id,b.id,b.name,b.github_repo,b.blocked,b.github_token is not null has_token,b.last_run_at,b.last_run_note,u.email from backends b left join users u on u.backend_id=b.id order by b.id`
  return <><h1>Backends</h1><RunAll /><Add /><div className="grid">{rows.map(b => <div className="card" key={b.id}><h3>{b.name}</h3>{b.github_repo ? <a href={`https://github.com/${b.github_repo}/actions`} target="_blank" rel="noreferrer">{b.github_repo}</a> : 'repo not set'}<br />{b.email ? <a href={`/logs?user=${b.user_id}`}>{b.email} · logs</a> : 'Free'}<br /><span className={b.blocked ? 'blocked' : 'active'}>{b.blocked ? 'blocked' : 'live'}</span><br /><form action={toggleBackend}><input type="hidden" name="id" value={b.id} /><button>{b.blocked ? 'Unblock' : 'Block'}</button></form>
    <form action={runOne}><input type="hidden" name="id" value={b.id} /><button>Run</button></form>
    <form action={saveGithub}><input type="hidden" name="id" value={b.id} /><input name="repo" placeholder="owner/repo" defaultValue={b.github_repo || ''} required /><input name="token" type="password" autoComplete="new-password" placeholder={b.has_token ? 'Token saved (type to replace)' : 'GitHub token'} /><button>Save</button></form>
    {b.last_run_at && <small>{b.last_run_at.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })} · {b.last_run_note}</small>}</div>)}</div></>
}
