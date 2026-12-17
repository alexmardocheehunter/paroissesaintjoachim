import Link from 'next/link'
import type { HoraireGroupe, ParamParoisse } from '@/lib/types'

const hh = (t: string) => { const h = +t.slice(0, 2), m = t.slice(3, 5); return m === '00' ? `${h} h` : `${h} h ${m}` }

export function Pied({ p, groupes }: { p: ParamParoisse; groupes: HoraireGroupe[] }) {
  const messes = groupes
    .map(g => ({ titre: g.titre, heures: g.horaires.filter(h => h.est_messe && h.heure).map(h => hh(h.heure!)) }))
    .filter(g => g.heures.length)
  const reseaux = [
    p.facebook && { href: p.facebook, label: 'Facebook' },
    p.whatsapp && { href: p.whatsapp, label: 'WhatsApp' },
    p.youtube && { href: p.youtube, label: 'YouTube' },
  ].filter(Boolean) as { href: string; label: string }[]
  return (
    <footer className="pied">
      <div className="wrap">
        <div className="pied-grille">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="logo-blanc"><img src="/logo-saint-joachim.png" alt="" width={150} height={140} /></div>
            <p>Paroisse catholique {p.nom.replace(/^Paroisse\s+/i, '')}<br />{p.lieu} · {p.diocese}</p>
          </div>
          <div>
            <h4>Messes</h4>
            <ul>{messes.length ? messes.map(m => <li key={m.titre}>{m.titre} : {m.heures.join(', ')}</li>) : <li><Link href="/horaires">Voir les horaires</Link></li>}</ul>
          </div>
          <div>
            <h4>Liens utiles</h4>
            <ul>
              <li><Link href="/sacrements">Sacrements</Link></li>
              <li><Link href="/agenda">Agenda</Link></li>
              <li><Link href="/photos">Photos</Link></li>
              <li><Link href="/intention-de-messe">Intention de messe</Link></li>
              <li><Link href="/don">Faire un don</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4>Nous suivre</h4>
            <ul>
              {reseaux.length
                ? reseaux.map(r => <li key={r.label}><a href={r.href} target="_blank" rel="noopener noreferrer">{r.label}</a></li>)
                : <li>{p.email ? <a href={`mailto:${p.email}`}>{p.email}</a> : 'Bientôt sur les réseaux'}</li>}
            </ul>
          </div>
        </div>
        <div className="pied-bas">
          <span>© {new Date().getFullYear()} {p.nom} d&apos;{p.lieu}</span>
          <span><Link href="/mentions-legales">Mentions légales</Link> · <Link href="/confidentialite">Confidentialité</Link> · <Link href="/plan-du-site">Plan du site</Link></span>
        </div>
      </div>
    </footer>
  )
}
