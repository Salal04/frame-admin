import { sql, requireAdmin } from '@/lib/core'
export default async function Home() {
  await requireAdmin()
  const [[s], days, ev] = await Promise.all([
    sql`select (select count(*) from users where status='requested') pending,(select count(*) from users where status in ('invited','active','blocked')) users,(select count(*) from users where status='active') active,(select count(*) from users where status='blocked') blocked,(select count(*) from videos) videos,(select count(*) from videos where flagged) flagged,(select count(*) from tickets where status='open') help`,
    sql`select to_char(at,'DD Mon') d, count(*)::int n from videos where at > now()-interval '14 days' group by 1, date(at) order by date(at)`,
    sql`select e.type, e.at, u.email from events e join users u on u.id=e.user_id order by e.at desc limit 15`])
  const max = Math.max(1, ...days.map(d => d.n))
  return <><h1>Overview</h1><div className="tiles">{[['pending', 'Requests waiting', '/requests'], ['help', 'Open help reports', '/help'], ['users', 'Users', '/users'], ['active', 'Active users', '/users'], ['blocked', 'Blocked', '/users'], ['videos', 'Videos', '/videos'], ['flagged', 'Flagged videos', '/videos']].map(([k, l, h]) => <a key={k} href={h} className={'card' + (['pending', 'help', 'flagged'].includes(k) && +s[k] ? ' hot' : '')}><div className="big">{s[k]}</div>{l}</a>)}</div>
    <div className="card"><h3>Videos, last 14 days</h3>{days.length ? days.map(d => <div key={d.d}>{d.d} · {d.n}<div className="bar" style={{ width: `${d.n / max * 100}%` }} /></div>) : 'No videos reported yet.'}</div>
    <div className="card"><h3>Live activity</h3>{ev.map((e, i) => <div key={i}>{e.at.toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })} · {e.email} · {e.type}</div>)}</div></>
}
