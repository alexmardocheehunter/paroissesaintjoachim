'use client'
import { useEffect, useState } from 'react'

export type MessesParJour = Record<number, [number, number, string][]>
const NOMS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const hh = (h: number, m: number) => `${h} h ${m < 10 ? '0' + m : m}`

function calculer(messes: MessesParJour, lieu: string) {
  const now = new Date()
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    for (const [h, m, quoi] of messes[d.getDay()] ?? []) {
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
      if (+t > +now - 15 * 60e3) {
        const q = i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : NOMS[d.getDay()]
        return { quand: `${q} ${hh(h, m)}`, quoi: `${quoi} · ${lieu}`, proche: +t - +now < 30 * 60e3 }
      }
    }
  }
  return null
}

export function ProchaineMesse({ messes, lieu = 'église paroissiale' }: { messes: MessesParJour; lieu?: string }) {
  const [r, setR] = useState<ReturnType<typeof calculer>>(null)
  useEffect(() => {
    const maj = () => setR(calculer(messes, lieu))
    maj()
    const t = setInterval(maj, 60e3)
    return () => clearInterval(t)
  }, [messes, lieu])
  const reduit = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <div className="prochaine-zone">
      <div className="wrap">
        <div className="prochaine apparait d3" aria-live="polite">
          <span className={`pt ${r?.proche && !reduit ? 'pulse' : ''}`} />
          <div>
            <div className="k">Prochaine messe</div>
            <div className="h">{r ? r.quand : '…'}</div>
            <div className="q">{r ? r.quoi : 'Consultez les horaires'}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
