import './globals.css'
import Nav from './Nav'
export const metadata = { title: 'Frame Control Room' }
export const viewport = { width: 'device-width', initialScale: 1 }
export default function Layout({ children }) {
  return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Fredoka:wght@500;600&display=swap" /></head>
    <body><Nav /><main>{children}</main></body></html>
}
