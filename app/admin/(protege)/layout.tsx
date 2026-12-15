import Link from 'next/link'
import { deconnexion } from '@/app/actions/admin'
import { NavAdmin } from '@/components/admin/NavAdmin'
import { exigerAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await exigerAdmin()
  return (
    <>
      <header className="a-barre">
        <div className="in">
          <Link className="marque-a" href="/admin">Saint Joachim · Admin</Link>
          <Link href="/" target="_blank">Voir le site ↗</Link>
          <form action={deconnexion}><button type="submit">Se déconnecter</button></form>
        </div>
      </header>
      <div className="a-corps">
        <NavAdmin />
        <main>{children}</main>
      </div>
    </>
  )
}
