'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Filets } from './Revelation'

export type PhotoVue = { id: string; grande: string; mini: string; legende: string | null; clair?: boolean }

export function Galerie({ photos, variante = 'accueil' }: { photos: PhotoVue[]; variante?: 'accueil' | 'mosaique' }) {
  const [index, setIndex] = useState<number | null>(null)
  const [on, setOn] = useState(false)
  const origine = useRef<HTMLElement | null>(null)
  const fermerBtn = useRef<HTMLButtonElement>(null)
  const x0 = useRef<number | null>(null)
  const n = photos.length

  const ouvrir = (i: number) => {
    origine.current = document.activeElement as HTMLElement
    setIndex(i); document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => { setOn(true); fermerBtn.current?.focus() })
  }
  const fermer = useCallback(() => {
    setOn(false); document.body.style.overflow = ''
    setTimeout(() => setIndex(null), 250)
    origine.current?.focus()
  }, [])
  const aller = useCallback((d: number) => setIndex(i => (i === null ? i : (i + d + n) % n)), [n])

  useEffect(() => {
    if (index === null) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermer()
      if (e.key === 'ArrowLeft') aller(-1)
      if (e.key === 'ArrowRight') aller(1)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [index, fermer, aller])

  const vignette = (p: PhotoVue, i: number, extra = '') => (
    <div key={p.id} className={`ph ${p.clair ? 'clair' : ''} ${extra}`.trim()} tabIndex={0} role="button"
      aria-label={`Agrandir la photo ${i + 1}${p.legende ? ' : ' + p.legende : ''}`}
      onClick={() => ouvrir(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(i) } }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={variante === 'accueil' && i === 0 ? p.grande : p.mini} alt={p.legende ?? ''} loading="lazy" decoding="async" />
      {extra.includes('cadre-int') && <Filets />}
    </div>
  )

  const courante = index !== null ? photos[index] : null
  return (
    <>
      {variante === 'accueil'
        ? <div className={`galerie ${n < 5 ? 'peu' : ''}`}>{photos.slice(0, 5).map((p, i) => vignette(p, i, i === 0 && n >= 5 ? 'cadre cadre-int' : ''))}</div>
        : <div className="mosaique">{photos.map((p, i) => vignette(p, i))}</div>}

      {index !== null && courante && (
        <div className={`visio ouvert ${on ? 'on' : ''}`} role="dialog" aria-modal="true" aria-label="Visionneuse photo"
          onTouchStart={e => { x0.current = e.touches[0].clientX }}
          onTouchEnd={e => { if (x0.current === null) return; const dx = e.changedTouches[0].clientX - x0.current; if (Math.abs(dx) > 50) aller(dx < 0 ? 1 : -1); x0.current = null }}>
          <div className="img">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={courante.grande} alt={courante.legende ?? ''} />
          </div>
          {courante.legende && <p className="legende">{courante.legende}</p>}
          <button ref={fermerBtn} className="x" aria-label="Fermer" onClick={fermer}>×</button>
          {n > 1 && <button className="prec" aria-label="Photo précédente" onClick={() => aller(-1)}>‹</button>}
          {n > 1 && <button className="suiv" aria-label="Photo suivante" onClick={() => aller(1)}>›</button>}
          <div className="compteur">{index + 1} / {n}</div>
        </div>
      )}
    </>
  )
}
