import { sql, requireAdmin } from '@/lib/core'
import { openVideo, flag } from '@/lib/actions'
export default async function Videos() {
  await requireAdmin()
  const rows = await sql`select v.*,u.email,u.consent_at from videos v join users u on u.id=v.user_id order by v.flagged desc, v.at desc limit 200`
  return <><h1>Videos</h1><div className="card"><table><tbody>{rows.map(v => <tr key={v.id}><td>{v.flagged && '🚩'} {v.title}</td><td>{v.email}</td><td>{v.status}</td><td>
    {v.consent_at && v.url ? <form action={openVideo} target="_blank"><input type="hidden" name="id" value={v.id} /><button>Watch</button></form> : 'no consent / link'}
    <form action={flag}><input type="hidden" name="id" value={v.id} /><button>{v.flagged ? 'Unflag' : 'Flag'}</button></form></td></tr>)}</tbody></table></div></>
}
