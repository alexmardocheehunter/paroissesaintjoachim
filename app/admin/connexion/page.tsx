import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CreerEmpreinte } from '@/components/admin/CreerEmpreinte'
import { FormulaireConnexion } from '@/components/admin/FormulaireConnexion'
import { adminConfigure, estConnecte } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function Connexion() {
  if (await estConnecte()) redirect('/admin')
  const conf = adminConfigure()
  return (
    <div className="a-connexion">
      <div className="boite">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-saint-joachim.png" alt="" width={90} height={84} />
        <h1>Administration du site</h1>
        {conf.ok ? <FormulaireConnexion /> : (
          <p className="a-message erreur">Le serveur n’est pas encore configuré. Variables manquantes : {conf.manque.join(', ')}.</p>
        )}
        {conf.manque.includes('ADMIN_PIN_HASH') && <CreerEmpreinte />}
        <Link href="/" className="aide">← Retour au site</Link>
      </div>
    </div>
  )
}
