import { sql, requireAdmin } from '@/lib/core'
import { decide } from '@/lib/actions'
export default async function Requests() {
  await requireAdmin()
  const rows = await sql`select id,email,name,status,request_note,requested_at from users where status in ('requested','rejected') order by status, requested_at`
  return <><h1>Access requests</h1>{!rows.length && <p>No requests waiting.</p>}{rows.map(u => <div className="card" key={u.id}><b>{u.name || u.email}</b> · {u.email} · <span>{u.status === 'requested' ? 'pending' : u.status}</span><br />{u.request_note}<br /><small>{u.requested_at?.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })}</small><br />
    <form action={decide}><input type="hidden" name="id" value={u.id} /><input name="reason" placeholder="Reason (if rejecting)" /><button name="ok" value="1">Approve</button>{u.status === 'requested' && <button name="ok" value="0">Reject</button>}</form></div>)}</>
}
