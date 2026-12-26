import './globals.css'
import Link from 'next/link'
export const metadata = { title: 'Frame Control Room' }
export default function Layout({ children }) {
  return <html lang="en"><body><nav><b>🎬 Control Room</b>{[['/', 'Overview'], ['/requests', 'Requests'], ['/users', 'Users'], ['/backends', 'Backends'], ['/videos', 'Videos'], ['/logs', 'Logs'], ['/plans', 'Plans'], ['/help', 'Help'], ['/notices', 'Announce']].map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav><main>{children}</main></body></html>
}
