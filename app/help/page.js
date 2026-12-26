import { sql, requireAdmin } from '@/lib/core'
import { solveTicket } from '@/lib/actions'
const when = d => d.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })
export default async function Help() {
  await requireAdmin()
  const rows = await sql`select t.*, u.email, p.name plan, t.due_at < now() late from tickets t join users u on u.id=t.user_id
    left join plans p on p.id = coalesce(case when u.plan_expires is null or u.plan_expires >= (now() at time zone 'Asia/Karachi')::date then u.plan_id end, (select id from plans where is_default limit 1))
    order by (t.status='solved'), t.due_at limit 100`
  const open = rows.filter(t => t.status === 'open')
  return <><h1>Help requests ({open.length} open)</h1>{!rows.length && <p>No reports yet.</p>}
    {rows.map(t => <div className="card" key={t.id}><b>#{t.id} {t.email}</b> · {t.plan} plan · <span className={t.status === 'solved' ? 'active' : t.late ? 'blocked' : ''}>{t.status === 'solved' ? `solved ${when(t.solved_at)}` : `${t.late ? 'OVERDUE' : 'reply due'} ${when(t.due_at)}`}</span>
      <p>{t.message}</p>
      {t.log_excerpt && <pre className="blocked" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 260, overflow: 'auto', fontSize: 13 }}>{t.log_excerpt}</pre>}
      <small>{when(t.at)}{t.run_file && ` · ${t.run_file}`} · <a href={`/logs?user=${t.user_id}`}>full logs</a></small><br />
      {t.status === 'open' ? <form action={solveTicket}><input type="hidden" name="id" value={t.id} /><input name="reply" placeholder="What was fixed (sent to user)" size="45" /><button>Solved, email user</button></form> : t.reply && <div>Reply: {t.reply}</div>}</div>)}</>
}
