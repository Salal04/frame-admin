import { sql, requireAdmin } from '@/lib/core'
export default async function Home() {
  await requireAdmin()
  const [[s], days, ev] = await Promise.all([
    sql`select (select count(*) from users where status='requested') pending,(select count(*) from users where status in ('invited','active','blocked')) users,(select count(*) from users where status='active') active,(select count(*) from users where status='blocked') blocked,(select count(*) from videos) videos,(select count(*) from videos where flagged) flagged`,
    sql`select to_char(at,'DD Mon') d, count(*)::int n from videos where at > now()-interval '14 days' group by 1, date(at) order by date(at)`,
    sql`select e.type, e.at, u.email from events e join users u on u.id=e.user_id order by e.at desc limit 15`])
  const max = Math.max(1, ...days.map(d => d.n))
  return <><h1>Overview</h1><div className="grid">{Object.entries(s).map(([k, v]) => <div className="card" key={k}><div className="big">{v}</div>{k}</div>)}</div>
    <div className="card"><h3>Videos, last 14 days</h3>{days.length ? days.map(d => <div key={d.d}>{d.d} · {d.n}<div className="bar" style={{ width: `${d.n / max * 100}%` }} /></div>) : 'No videos reported yet.'}</div>
    <div className="card"><h3>Live activity</h3>{ev.map((e, i) => <div key={i}>{e.at.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })} · {e.email} · {e.type}</div>)}</div></>
}
