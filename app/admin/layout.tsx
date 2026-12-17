import type { Metadata } from 'next'
import './admin.css'

export const metadata: Metadata = { title: 'Administration', robots: { index: false, follow: false } }

export default function AdminRacine({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>
}
