import type { ParamParoisse } from '@/lib/types'
import { sansProvisoire } from '@/lib/provisoire'
import { Plaque } from './Plaque'

export function lienItineraire(p: ParamParoisse): string {
  if (p.lien_itineraire) return p.lien_itineraire
  const q = p.latitude && p.longitude ? `${p.latitude},${p.longitude}` : `${p.nom}, ${p.adresse}`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

function carte(p: ParamParoisse): string | null {
  const lat = parseFloat(p.latitude), lng = parseFloat(p.longitude)
  if (!isFinite(lat) || !isFinite(lng)) return null
  const d = 0.006
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d}%2C${lat - d}%2C${lng + d}%2C${lat + d}&layer=mapnik&marker=${lat}%2C${lng}`
}

export function NousTrouver({ p, titreNiveau = 'h2' }: { p: ParamParoisse; titreNiveau?: 'h1' | 'h2' }) {
  const tel = p.telephone.replace(/[^\d+]/g, '')
  const src = carte(p)
  const H = titreNiveau
  return (
    <div className="wrap trouver">
      <div className="carte-plan ph clair monte">
        {src
          ? <iframe src={src} title={`Plan d'accès à la ${p.nom}`} loading="lazy" referrerPolicy="no-referrer" />
          : <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/notre-eglise/01.jpg" alt="L'église Saint Joachim vue depuis le parvis" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            <a href={lienItineraire(p)} target="_blank" rel="noopener noreferrer" className="lbl lbl-photo" style={{ zIndex: 2 }}>Ouvrir le plan dans Google Maps</a>
          </>}
      </div>
      <div className="coord monte">
        <Plaque>NOUS TROUVER</Plaque>
        <H className="titre-section" id="t-trouver" style={{ marginBottom: 28 }}>Venir à la <em>paroisse</em></H>
        <dl>
          <div><dt>Adresse</dt><dd>{p.adresse}{sansProvisoire(p.reperes) && <><br /><span style={{ color: 'var(--encre-douce)' }}>{sansProvisoire(p.reperes)}</span></>}</dd></div>
          {p.secretariat && <div><dt>Secrétariat</dt><dd>{p.secretariat}</dd></div>}
          {p.telephone && <div><dt>Téléphone</dt><dd><a href={`tel:${tel}`}>{p.telephone}</a></dd></div>}
          {p.email && <div><dt>E-mail</dt><dd><a href={`mailto:${p.email}`}>{p.email}</a></dd></div>}
        </dl>
        <div className="boutons">
          {tel && <a className="btn btn-plein" href={`tel:${tel}`}>Appeler</a>}
          <a className="btn btn-ligne" href={lienItineraire(p)} target="_blank" rel="noopener noreferrer">Itinéraire</a>
        </div>
      </div>
    </div>
  )
}
