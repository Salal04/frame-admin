'use client'
import { useActionState } from 'react'
import { addBackend } from '@/lib/actions'
export default function Add() {
  const [key, action, busy] = useActionState(addBackend, '')
  return <><form action={action}><input name="name" placeholder="Name" required /><input name="repo" placeholder="owner/repo" /><input name="social" placeholder="owner/social-repo (optional)" /><input name="token" type="password" autoComplete="new-password" placeholder="GitHub token" /><button disabled={busy}>Add backend</button></form>{key && <div className="card">Copy now, shown only once. GitHub secret BACKEND_KEY:<br /><code>{key}</code></div>}</>
}
