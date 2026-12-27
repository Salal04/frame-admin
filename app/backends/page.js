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
  const repo = (r, label) => r && <a href={`https://github.com/${r}/actions`} target="_blank" rel="noreferrer">{label} repo</a>
  return <><h1>Backends</h1><div className="tools"><RunAll /></div><details className="card"><summary>Add a backend</summary><Add /></details><div className="grid">{rows.map(b => <div className="card" key={b.id}>
    <div className="head"><h3>{b.name}</h3><span className={b.blocked ? 'blocked' : 'active'}>{b.blocked ? 'blocked' : 'live'}</span></div>
    <p className="sub links">{repo(b.github_repo, 'Video')}{repo(b.social_repo, 'Upload')}{!b.github_repo && !b.social_repo && 'Repo not set'}</p>
    <dl className="stats"><div><dt>Users</dt><dd>{b.users.length} of {b.max_users}</dd></div><div><dt>Last run</dt><dd>{b.last_run_at ? b.last_run_at.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }) : 'Never'}</dd></div></dl>
    <form action={runOne}><input type="hidden" name="id" value={b.id} /><button name="what" value="video">Run videos</button>{b.social_repo && <button name="what" value="upload">Run uploads</button>}</form>
    {b.users.length > 0 && <details><summary>Users and logs</summary>{b.users.map(u => <p key={u.id}><a href={`/logs?user=${u.id}`}>{u.email}</a></p>)}</details>}
    {b.last_run_note && <details><summary>Last run result</summary><p>{b.last_run_note}</p></details>}
    <details><summary>Settings</summary>
      <form action={saveGithub} className="stack"><input type="hidden" name="id" value={b.id} /><label>Video repo<input name="repo" placeholder="owner/repo" defaultValue={b.github_repo || ''} required /></label><label>Upload repo<input name="social" placeholder="owner/social-repo" defaultValue={b.social_repo || ''} /></label><label>GitHub token<input name="token" type="password" autoComplete="new-password" placeholder={b.has_token ? 'Saved (type to replace)' : 'Paste token'} /></label><button>Save GitHub details</button></form>
      <form action={setCapacity} className="stack"><input type="hidden" name="id" value={b.id} /><label>Maximum users<input type="number" name="max" min="1" defaultValue={b.max_users} /></label><button>Save limit</button></form>
      <div className="foot"><form action={toggleBackend}><input type="hidden" name="id" value={b.id} /><button className="quiet">{b.blocked ? 'Unblock' : 'Block'}</button></form><Delete id={b.id} name={b.name} users={b.users.length} /></div></details>
  </div>)}</div></>
}
