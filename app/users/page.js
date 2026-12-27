import { sql, requireAdmin } from '@/lib/core'
import { invite, toggleUser, assign, notify, setPlan } from '@/lib/actions'
export default async function Users({ searchParams }) {
  await requireAdmin()
  const h = +(await searchParams).history || 0
  const [users, backends, history, plans] = await Promise.all([
    sql`select u.id,u.email,u.status,u.backend_id,u.last_login,u.plan_id,u.plan_expires::text,u.bonus,(select count(*) from usage x where x.user_id=u.id and x.kind='build' and x.at >= date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi')::int today,count(v.id)::int videos from users u left join videos v on v.user_id=u.id where u.status not in ('requested','rejected') group by u.id order by u.id`,
    sql`select id,name,max_users from backends order by id`,
    sql`select type,detail,at from events where user_id=${h} order by at desc limit 100`,
    sql`select id,name,is_default from plans order by id`])
  const count = id => users.filter(x => x.backend_id === id).length
  const seenAt = d => d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }) : 'Never'
  const options = list => list.map(b => <option key={b.id} value={b.id}>{b.name} ({count(b.id)}/{b.max_users})</option>)
  return <><h1>Users</h1>
    <details className="card"><summary>Add a user</summary><form action={invite} className="stack"><input name="email" type="email" placeholder="email@gmail.com" aria-label="Email" required /><select name="plan" aria-label="Plan"><option value="">Default plan</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><select name="backend" aria-label="Backend"><option value="">No backend</option>{options(backends.filter(b => count(b.id) < b.max_users))}</select><button>Add user</button></form></details>
    {h > 0 && <div className="card"><div className="head"><h3>History: {users.find(u => u.id === h)?.email}</h3><a href="/users">Close</a></div><div className="scroll">{history.map((e, i) => <p key={i}><b>{e.type.replaceAll('_', ' ')}</b> <small>{e.at.toISOString().slice(0, 16).replace('T', ' ')} {e.detail && Object.entries(e.detail).map(([k, v]) => `${k}: ${v}`).join(', ')}</small></p>)}</div></div>}
    <div className="grid">{users.map(u => <div className="card" key={u.id}>
      <div className="head"><h3>{u.email}</h3><span className={u.status === 'blocked' ? 'blocked' : u.status === 'active' ? 'active' : 'wait'}>{u.status}</span></div>
      <p className="sub">{plans.find(p => p.id === u.plan_id)?.name || 'Default plan'}, {backends.find(b => b.id === u.backend_id)?.name || 'no backend'}</p>
      <dl className="stats"><div><dt>Videos</dt><dd>{u.videos}</dd></div><div><dt>Today</dt><dd>{u.today}</dd></div><div><dt>Last login</dt><dd>{seenAt(u.last_login)}</dd></div></dl>
      <details><summary>Plan and backend</summary>
        <form action={assign} className="stack"><input type="hidden" name="id" value={u.id} /><label>Backend<select name="backend" key={u.backend_id} defaultValue={u.backend_id || ''}><option value="">No backend</option>{options(backends.filter(b => b.id === u.backend_id || count(b.id) < b.max_users))}</select></label><button>Assign backend</button></form>
        <form action={setPlan} className="stack" key={`${u.plan_id}-${u.plan_expires}-${u.bonus}`}><input type="hidden" name="id" value={u.id} /><label>Plan<select name="plan" defaultValue={u.plan_id || ''}><option value="">Default plan</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Valid until<input type="date" name="expires" defaultValue={u.plan_expires || ''} /></label><label>Bonus videos<input type="number" name="bonus" min="0" defaultValue={u.bonus} /></label><button>Save plan</button></form></details>
      <details><summary>Send a message</summary><form action={notify} className="stack"><input type="hidden" name="id" value={u.id} /><select name="kind" aria-label="Type"><option value="warning">Warning</option><option value="info">Notice</option></select><input name="body" placeholder="Message" aria-label="Message" required /><button>Send</button></form></details>
      <div className="foot"><a href={`/users?history=${u.id}`}>History</a><form action={toggleUser}><input type="hidden" name="id" value={u.id} /><button className={u.status === 'blocked' ? '' : 'quiet'}>{u.status === 'blocked' ? 'Unblock' : 'Block email'}</button></form></div>
    </div>)}</div></>
}
