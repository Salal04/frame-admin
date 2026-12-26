import { sql, requireAdmin } from '@/lib/core'
import { savePlanDef, defaultPlan } from '@/lib/actions'
const FIELDS = [['daily_builds', 'Videos built / day'], ['monthly_builds', 'Videos built / month'], ['daily_adds', 'Videos added / day'], ['daily_uploads', 'Uploads / day'], ['max_minutes', 'Max minutes / video'], ['support_hours', 'Reply within (hours)']]
export default async function Plans() {
  await requireAdmin()
  const rows = await sql`select p.*, (select count(*) from users u where u.plan_id=p.id)::int users from plans p order by p.id`
  const form = p => <form action={savePlanDef}><input type="hidden" name="id" value={p.id || ''} /><input name="name" placeholder="Plan name" defaultValue={p.name || ''} required />
    {FIELDS.map(([k, l]) => <label key={k}>{l} <input type="number" min="0" name={k} defaultValue={p[k] ?? ''} placeholder="∞" style={{ width: 80 }} /></label>)}<button>{p.id ? 'Save' : 'Create plan'}</button></form>
  return <><h1>Plans</h1><p>An empty box means unlimited.</p>
    {rows.map(p => <div className="card" key={p.id}><b>{p.name}</b> · {p.users} user(s) {p.is_default && '· default for new users'}<br />{form(p)}
      {!p.is_default && <form action={defaultPlan}><input type="hidden" name="id" value={p.id} /><button>Make default</button></form>}</div>)}
    <div className="card"><h3>New plan</h3>{form({})}</div></>
}
