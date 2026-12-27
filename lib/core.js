import 'server-only'
import crypto from 'node:crypto'
import nodemailer from 'nodemailer'
import { BOT } from './bot'
import { template } from './email'
import { neon } from '@neondatabase/serverless'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
export const sql = (...a) => neon(process.env.DATABASE_URL)(...a)
const sign = v => { if (!process.env.ADMIN_SECRET) throw new Error('ADMIN_SECRET missing'); return crypto.createHmac('sha256', process.env.ADMIN_SECRET).update(v).digest('base64url') }
export const isAdmin = e => (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).includes(e)
export const makeToken = email => { const v = Buffer.from(JSON.stringify({ email, exp: Date.now() + 8 * 36e5 })).toString('base64url'); return `${v}.${sign(v)}` }
export async function requireAdmin() {
  const [v, s] = ((await cookies()).get('admin')?.value || '').split('.')
  if (v && s && s.length === sign(v).length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(sign(v)))) {
    const d = JSON.parse(Buffer.from(v, 'base64url'))
    if (d.exp > Date.now() && isAdmin(d.email)) return d.email
  }
  redirect('/login')
}
export const log = (uid, type, detail = {}) => sql`insert into events(user_id,type,detail) values(${uid},${type},${JSON.stringify(detail)})`
export async function mail(to, subject, message) {
  const { SMTP_USER: user, SMTP_PASS: pass, FRAME_URL } = process.env
  if (!user) return false
  try { await nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }).sendMail({ from: `Frame AI <${user}>`, to, subject, ...template(message, FRAME_URL),
    attachments: [{ filename: 'frame-bot.png', content: BOT, encoding: 'base64', cid: 'bot' }] }); return true }
  catch (e) { console.error('mail failed', e.message); return false }
}
