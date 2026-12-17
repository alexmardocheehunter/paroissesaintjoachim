'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icone } from './Icones'

export const NAV = [
  { href: '/la-paroisse', label: 'La paroisse' },
  { href: '/mouvements', label: 'Vie paroissiale' },
  { href: '/horaires', label: 'Célébrations' },
  { href: '/actualites', label: 'Actualités' },
  { href: '/agenda', label: 'Agenda' },
  { href: '/photos', label: 'Médiathèque' },
]

export function EnTete({ nom, lieu, telephone }: { nom: string; lieu: string; telephone: string }) {
  const chemin = usePathname()
  const [defile, setDefile] = useState(false)
  const [ouvert, setOuvert] = useState(false)
  const [barreCachee, setBarreCachee] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const panneau = useRef<HTMLDivElement>(null)
  const tel = telephone.replace(/[^\d+]/g, '')

  useEffect(() => {
    let dernier = 0
    const f = () => { const y = scrollY; setDefile(y > 80); setBarreCachee(y > dernier && y > 200); dernier = y }
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

  useEffect(() => { setOuvert(false) }, [chemin])

  useEffect(() => {
    document.body.style.overflow = ouvert ? 'hidden' : ''
    if (ouvert) panneau.current?.querySelector('a')?.focus()
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape' && ouvert) { setOuvert(false); bouton.current?.focus() } }
    addEventListener('keydown', echap)
    return () => removeEventListener('keydown', echap)
  }, [ouvert])

  const actif = (href: string) => chemin === href || chemin.startsWith(href + '/')
  const reduit = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <>
      <header className={`entete ${defile ? 'defile' : ''}`}>
        <div className="wrap">
          <Link className="marque" href="/" aria-label={`${nom}, accueil`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-saint-joachim.png" alt="Logo de la paroisse Saint Joachim" width={150} height={140} />
            <div><div className="nom">{nom}</div><span className="lieu">{lieu.toUpperCase()}</span></div>
          </Link>
          <nav className="nav" aria-label="Menu principal">
            <ul>
              {NAV.map(n => <li key={n.href}><Link href={n.href} aria-current={actif(n.href) ? 'page' : undefined}>{n.label}</Link></li>)}
            </ul>
          </nav>
          <div className="actions-entete">
            <Link className="btn btn-plein btn-don-entete" href="/don">Faire un don</Link>
            <button ref={bouton} className="btn-menu" aria-label="Ouvrir le menu" aria-expanded={ouvert} aria-controls="panneau" onClick={() => setOuvert(true)}>
              {Icone.menu}
            </button>
          </div>
        </div>
      </header>

      <div ref={panneau} className={`panneau ${ouvert ? 'ouvert' : ''}`} id="panneau" aria-hidden={!ouvert} inert={!ouvert}>
        <div className="haut">
          <span className="plaque"><span>MENU</span></span>
          <button className="fermer" aria-label="Fermer le menu" onClick={() => { setOuvert(false); bouton.current?.focus() }}>×</button>
        </div>
        <ul>
          {[...NAV, { href: '/contact', label: 'Contact' }].map((n, i) => (
            <li key={n.href} style={{ transitionDelay: ouvert && !reduit ? `${80 + i * 40}ms` : '0ms' }}>
              <Link href={n.href} onClick={() => setOuvert(false)}>{n.label}</Link>
            </li>
          ))}
        </ul>
        <div className="pied-panneau">
          <Link className="btn btn-blanc" href="/don" onClick={() => setOuvert(false)}>Faire un don</Link>
          {tel && <a className="btn btn-ligne-blanc" href={`tel:${tel}`}>Appeler la paroisse</a>}
        </div>
      </div>

      <nav className={`barre ${barreCachee ? 'cache' : ''}`} aria-label="Actions rapides">
        <Link href="/horaires">{Icone.horloge}Horaires</Link>
        <Link href="/agenda">{Icone.agenda}Agenda</Link>
        {tel ? <a href={`tel:${tel}`}>{Icone.tel}Appeler</a> : <Link href="/contact">{Icone.tel}Contact</Link>}
        <Link href="/contact">{Icone.lieu}Itinéraire</Link>
      </nav>
    </>
  )
}
