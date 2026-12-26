import { NextResponse } from 'next/server'
import { isAdmin, makeToken } from '@/lib/core'
export async function POST(req) {
  const p = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(await req.text())).then(r => r.ok ? r.json() : null)
  const email = p?.email?.toLowerCase()
  if (!p || p.aud !== process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || p.email_verified !== 'true' || !isAdmin(email)) return new NextResponse(null, { status: 403 })
  const res = NextResponse.json({ ok: true })
  res.cookies.set('admin', makeToken(email), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 8 * 3600, path: '/' })
  return res
}
