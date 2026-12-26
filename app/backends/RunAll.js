'use client'
import { useActionState } from 'react'
import { runAll } from '@/lib/actions'
export default function RunAll() {
  const [results, action, busy] = useActionState(runAll, null)
  return <><form action={action}><button disabled={busy}>{busy ? 'Starting…' : '▶ Run all backends'}</button></form>
    {results && <div className="card"><b>{results.filter(r => r.ok).length} of {results.length} started</b>{results.map(r => <div key={r.id}><span className={r.ok ? 'active' : 'blocked'}>{r.name}</span> · {r.note}</div>)}</div>}</>
}
