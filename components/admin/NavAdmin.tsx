'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LIENS = [
  ['/admin', 'Tableau de bord'], ['/admin/flash', 'Infos flash'], ['/admin/annonces', 'Annonces'],
  ['/admin/actualites', 'Actualités'], ['/admin/agenda', 'Agenda'], ['/admin/horaires', 'Horaires'],
  ['/admin/photos', 'Photos'], ['/admin/mouvements', 'Mouvements'], ['/admin/pages', 'Pages'],
  ['/admin/intentions', 'Intentions de messe'], ['/admin/facebook', 'Facebook'], ['/admin/parametres', 'Paramètres'],
]

export function NavAdmin() {
  const c = usePathname()
  return (
    <nav className="a-nav" aria-label="Administration">
      <ul>{LIENS.map(([h, l]) => (
        <li key={h}><Link href={h} aria-current={(h === '/admin' ? c === h : c.startsWith(h)) ? 'page' : undefined}>{l}</Link></li>
      ))}</ul>
    </nav>
  )
}
