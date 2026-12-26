import { sql, requireAdmin } from '@/lib/core'
import { notify, removeNotice } from '@/lib/actions'
export default async function Notices() {
  await requireAdmin()
  const rows = await sql`select * from notices where user_id is null order by at desc`
  return <><h1>Announce to everyone</h1><form action={notify}><input name="body" placeholder="Message" size="40" required /><button>Publish</button></form>{rows.map(n => <div className="card" key={n.id}>{n.body} <form action={removeNotice}><input type="hidden" name="id" value={n.id} /><button>Remove</button></form></div>)}</>
}
