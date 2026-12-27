import { sql, requireAdmin } from '@/lib/core'
import { decide, toggleUser } from '@/lib/actions'
export default async function Requests() {
  await requireAdmin()
  const rows = await sql`select id,email,name,status,request_note,requested_at,makes,heard_from,appeal_at from users where status in ('requested','rejected') or (status='blocked' and appeal_at is not null) order by status, requested_at`
  return <><h1>Access requests</h1>{!rows.length && <p>No requests waiting.</p>}{rows.map(u => <div className="card" key={u.id}><b>{u.name || u.email}</b> · {u.email} · <span>{u.status === 'requested' ? 'pending' : u.status}</span><br />{u.request_note}<br />{(u.makes || u.heard_from) && <div>Wants to make: {u.makes || 'not said'}. Heard from: {u.heard_from || 'not said'}.</div>}<small>{u.requested_at?.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })}</small><br />
    {u.status === 'blocked' ? <form action={toggleUser}><input type="hidden" name="id" value={u.id} /><button>Unblock</button></form> : <form action={decide}><input type="hidden" name="id" value={u.id} /><input name="reason" placeholder="Reason (if rejecting)" /><button name="ok" value="1">Approve</button>{u.status === 'requested' && <button name="ok" value="0">Reject</button>}</form>}</div>)}</>
}
