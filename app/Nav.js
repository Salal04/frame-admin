'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import Robot from './Robot'

const LINKS = [['/', 'Overview', '🏠'], ['/requests', 'Requests', '🎟️'], ['/users', 'Users', '👥'], ['/backends', 'Backends', '⚙️'], ['/videos', 'Videos', '🎬'], ['/logs', 'Logs', '📜'], ['/plans', 'Plans', '💎'], ['/help', 'Help', '🛟'], ['/notices', 'Announce', '📣']]

export default function Nav() {
  const path = usePathname(), [open, setOpen] = useState(false)
  if (path === '/login') return null
  const here = LINKS.find(([h]) => h === path)
  return <header className="side">
    <b className="logo"><Robot mood="idle" size={38} />Control Room</b>
    <button className="menubtn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : here?.[1] || 'Menu'} ▾</button>
    <nav aria-label="Main" className={open ? 'open' : ''}>{LINKS.map(([h, t, i]) => <Link key={h} href={h} className={h === path ? 'on' : ''} aria-current={h === path ? 'page' : undefined} onClick={() => setOpen(false)}><span aria-hidden="true">{i}</span>{t}</Link>)}</nav>
  </header>
}
