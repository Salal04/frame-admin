import { sql, requireAdmin } from '@/lib/core'
import { savePlanDef, defaultPlan } from '@/lib/actions'
const FIELDS = [['daily_builds', 'Videos built / day'], ['monthly_builds', 'Videos built / month'], ['daily_adds', 'Videos added / day'], ['daily_uploads', 'Uploads / day'], ['max_minutes', 'Max minutes / video'], ['support_hours', 'Reply within (hours)']]
export default async function Plans() {
  await requireAdmin()
  const rows = await sql`select p.*, (select count(*) from users u where u.plan_id=p.id)::int users from plans p order by p.id`
  const form = p => <form action={savePlanDef} className="stack"><input type="hidden" name="id" value={p.id || ''} /><label>Plan name<input name="name" defaultValue={p.name || ''} required /></label>
    {FIELDS.map(([k, l]) => <label key={k}>{l}<input type="number" min="0" name={k} defaultValue={p[k] ?? ''} placeholder="Unlimited" /></label>)}<button>{p.id ? 'Save plan' : 'Create plan'}</button></form>
  return <><h1>Plans</h1><p>∞ means unlimited. In the edit form, leave a box empty for unlimited.</p>
    <div className="grid">{rows.map(p => <div className="card" key={p.id}><div className="head"><h3>{p.name}</h3>{p.is_default && <span className="active">default</span>}</div><p className="sub">{p.users} user(s)</p>
      <dl className="stats">{FIELDS.map(([k, l]) => <div key={k}><dt>{l}</dt><dd>{p[k] ?? '∞'}</dd></div>)}</dl>
      <details><summary>Edit</summary>{form(p)}{!p.is_default && <form action={defaultPlan}><input type="hidden" name="id" value={p.id} /><button className="quiet">Make default</button></form>}</details></div>)}</div>
    <details className="card"><summary>New plan</summary>{form({})}</details></>
}
