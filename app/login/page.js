'use client'
import Robot from '../Robot'
import Script from 'next/script'
import { useState } from 'react'
export default function Login() {
  const [err, setErr] = useState('')
  const start = () => {
    window.google.accounts.id.initialize({ client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID, callback: async r => {
      const x = await fetch('/api/login', { method: 'POST', body: r.credential })
      x.ok ? location.assign('/') : setErr('This account is not an admin.') } })
    window.google.accounts.id.renderButton(document.getElementById('g'), { theme: 'outline' })
  }
  return <div className="card login"><Robot mood="wave" size={120} /><h2>Admin sign in</h2><div id="g" />{err}<Script src="https://accounts.google.com/gsi/client" onReady={start} /></div>
}
