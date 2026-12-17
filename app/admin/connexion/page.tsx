import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CreerEmpreinte } from '@/components/admin/CreerEmpreinte'
import { FormulaireConnexion } from '@/components/admin/FormulaireConnexion'
import { adminConfigure, estConnecte, etatEmpreinte } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function Connexion() {
  if (await estConnecte()) redirect('/admin')
  const conf = adminConfigure()
  const empreinte = etatEmpreinte()
  return (
    <div className="a-connexion">
      <div className="boite">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-saint-joachim.png" alt="" width={90} height={84} />
        <h1>Administration du site</h1>
        {conf.ok ? <FormulaireConnexion /> : (
          <p className="a-message erreur">Le serveur n’est pas encore configuré. Variables manquantes : {conf.manque.join(', ')}.</p>
        )}
        {conf.ok && empreinte === 'invalide' && (
          <p className="a-message erreur">La valeur ADMIN_PIN_HASH enregistrée dans Vercel n’est pas une empreinte valide : aucun code ne peut être accepté. Créez une nouvelle empreinte ci-dessous.</p>
        )}
        {(conf.manque.includes('ADMIN_PIN_HASH') || empreinte === 'invalide') ? <CreerEmpreinte /> : (
          <details className="aide" style={{ textAlign: 'left' }}>
            <summary style={{ cursor: 'pointer' }}>Code oublié ou à changer ?</summary>
            <p style={{ margin: '8px 0' }}>Créez une nouvelle empreinte, remplacez ADMIN_PIN_HASH dans Vercel, puis redéployez. L’ancien code cessera alors de fonctionner.</p>
            <CreerEmpreinte />
          </details>
        )}
        <Link href="/" className="aide">← Retour au site</Link>
      </div>
    </div>
  )
}
