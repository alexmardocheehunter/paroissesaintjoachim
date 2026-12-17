'use client'
import { useEffect, useState } from 'react'
import { tempsLiturgique, type TempsLiturgique } from '@/lib/liturgie'
import { Icone } from './Icones'

export function Liturgie({ initial }: { initial: TempsLiturgique }) {
  const [t, setT] = useState(initial)
  useEffect(() => { setT(tempsLiturgique(new Date())) }, [])
  return (
    <div className={`liturgie ${t.clair ? 'clair' : ''}`} role="note" aria-label="Temps liturgique"
      style={{ '--liturgie': t.fond, '--liturgie-texte': t.texte } as React.CSSProperties}>
      <div className="wrap">
        <div className="temps">
          {Icone.croix}
          <span>{t.nom}</span><span className="detail">{t.detail}</span>
        </div>
        <a href="https://www.aelf.org/" target="_blank" rel="noopener noreferrer">Lectures du jour</a>
      </div>
    </div>
  )
}
