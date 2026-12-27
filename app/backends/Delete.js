'use client'
import { deleteBackend } from '@/lib/actions'
export default function Delete({ id, name, users }) {
  const ask = e => { if (!confirm(`Delete backend "${name}"?${users ? ` ${users} user(s) will be left without a backend.` : ''} This cannot be undone.`)) e.preventDefault() }
  return <form action={deleteBackend} onSubmit={ask}><input type="hidden" name="id" value={id} /><button>Delete</button></form>
}
