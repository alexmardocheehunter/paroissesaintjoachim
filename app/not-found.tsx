import Link from 'next/link'

export default function NotFound() {
  return (
    <main style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', textAlign: 'center', padding: 24 }}>
      <div>
        <span className="plaque"><span>PAGE INTROUVABLE</span></span>
        <h1 className="titre-section" style={{ margin: '16px 0 12px' }}>Cette page n&apos;existe <em>pas</em></h1>
        <p>Elle a peut-être été déplacée ou supprimée.</p>
        <Link className="btn btn-plein" href="/">Retour à l&apos;accueil</Link>
      </div>
    </main>
  )
}
