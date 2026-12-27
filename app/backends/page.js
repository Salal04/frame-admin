import { sql, requireAdmin } from '@/lib/core'
import { toggleBackend, saveGithub, runOne, setCapacity } from '@/lib/actions'
import Add from './Add'
import RunAll from './RunAll'
import Delete from './Delete'
export default async function Backends() {
  await requireAdmin()
  const rows = await sql`select b.id,b.name,b.github_repo,b.social_repo,b.blocked,b.max_users,b.github_token is not null has_token,b.last_run_at,b.last_run_note,
    coalesce((select json_agg(json_build_object('id',u.id,'email',u.email) order by u.id) from users u where u.backend_id=b.id),'[]') users
    from backends b order by b.id`
  return <><h1>Backends</h1><RunAll /><Add /><div className="grid">{rows.map(b => <div className="card" key={b.id}><h3>{b.name}</h3>{b.github_repo ? <a href={`https://github.com/${b.github_repo}/actions`} target="_blank" rel="noreferrer">{b.github_repo}</a> : 'repo not set'}{b.social_repo && <><br /><a href={`https://github.com/${b.social_repo}/actions`} target="_blank" rel="noreferrer">{b.social_repo}</a> (uploads)</>}<br />{b.users.length ? b.users.map(u => <div key={u.id}><a href={`/logs?user=${u.id}`}>{u.email} · logs</a></div>) : 'Free'}<form action={runOne}><input type="hidden" name="id" value={b.id} /><button name="what" value="video">Run videos</button>{b.social_repo && <button name="what" value="upload">Run uploads</button>}</form><br /><span className={b.blocked ? 'blocked' : 'active'}>{b.blocked ? 'blocked' : 'live'}</span><details><summary>Settings</summary><form action={setCapacity}><input type="hidden" name="id" value={b.id} /><label>Users {b.users.length} / <input type="number" name="max" min="1" defaultValue={b.max_users} style={{ width: 70 }} /></label><button>Set</button></form><form action={toggleBackend}><input type="hidden" name="id" value={b.id} /><button>{b.blocked ? 'Unblock' : 'Block'}</button></form>
    <Delete id={b.id} name={b.name} users={b.users.length} />
    <form action={saveGithub}><input type="hidden" name="id" value={b.id} /><input name="repo" placeholder="owner/repo" defaultValue={b.github_repo || ''} required /><input name="social" placeholder="owner/social-repo" defaultValue={b.social_repo || ''} /><input name="token" type="password" autoComplete="new-password" placeholder={b.has_token ? 'Token saved (type to replace)' : 'GitHub token'} /><button>Save</button></form></details>
    {b.last_run_at && <small>{b.last_run_at.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })} · {b.last_run_note}</small>}</div>)}</div></>
}
