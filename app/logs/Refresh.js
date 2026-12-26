'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
export default function Refresh() {
  const router = useRouter()
  useEffect(() => { const t = setInterval(() => router.refresh(), 60000); return () => clearInterval(t) }, [router])
  return <button onClick={() => router.refresh()}>Refresh</button>
}
