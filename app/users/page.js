import { sql, requireAdmin } from '@/lib/core'
import { invite, toggleUser, assign, notify } from '@/lib/actions'
export default async function Users({ searchParams }) {
  await requireAdmin()
  const h = +(await searchParams).history || 0
  const [users, backends, history] = await Promise.all([
    sql`select u.id,u.email,u.status,u.backend_id,u.last_login,count(v.id)::int videos from users u left join videos v on v.user_id=u.id where u.status not in ('requested','rejected') group by u.id order by u.id`,
    sql`select id,name from backends order by id`,
    sql`select type,detail,at from events where user_id=${h} order by at desc limit 100`])
  return <><h1>Users</h1><form action={invite}><input name="email" type="email" placeholder="email@gmail.com" required /><button>Invite</button></form>
    {h > 0 && <div className="card"><h3>History: {users.find(u => u.id === h)?.email}</h3>{history.map((e, i) => <div key={i}>{e.at.toISOString().slice(0, 16)} · {e.type} {e.detail && JSON.stringify(e.detail)}</div>)}</div>}
    {users.map(u => <div className="card" key={u.id}><b>{u.email}</b> <span className={u.status}>{u.status}</span> · {u.videos} videos · last login {u.last_login?.toISOString().slice(0, 10) || 'never'} · <a href={`/users?history=${u.id}`}>history</a><br />
      <form action={assign}><input type="hidden" name="id" value={u.id} /><select name="backend" key={u.backend_id} defaultValue={u.backend_id || ''}><option value="">No backend</option>{backends.filter(b => b.id === u.backend_id || !users.some(x => x.backend_id === b.id)).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select><button>Assign</button></form>
      <form action={notify}><input type="hidden" name="id" value={u.id} /><select name="kind"><option value="warning">Warning</option><option value="info">Notice</option></select><input name="body" placeholder="Message" required /><button>Send</button></form>
      <form action={toggleUser}><input type="hidden" name="id" value={u.id} /><button>{u.status === 'blocked' ? 'Unblock' : 'Block email'}</button></form></div>)}</>
}
