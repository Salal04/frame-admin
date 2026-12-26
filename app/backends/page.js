import { sql, requireAdmin } from '@/lib/core'
import { toggleBackend } from '@/lib/actions'
import Add from './Add'
export default async function Backends() {
  await requireAdmin()
  const rows = await sql`select b.id,b.name,b.github_repo,b.blocked,u.email from backends b left join users u on u.backend_id=b.id order by b.id`
  return <><h1>Backends</h1><Add /><div className="grid">{rows.map(b => <div className="card" key={b.id}><h3>{b.name}</h3>{b.github_repo}<br />{b.email || 'Free'}<br /><span className={b.blocked ? 'blocked' : 'active'}>{b.blocked ? 'blocked' : 'live'}</span><br /><form action={toggleBackend}><input type="hidden" name="id" value={b.id} /><button>{b.blocked ? 'Unblock' : 'Block'}</button></form></div>)}</div></>
}
