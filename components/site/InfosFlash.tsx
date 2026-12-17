'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export type MessageFlash = { texte: string; lien: string | null }

export function InfosFlash({ messages }: { messages: MessageFlash[] }) {
  const [i, setI] = useState(0)
  const [pause, setPause] = useState(false)
  const [cache, setCache] = useState(false)
  useEffect(() => {
    if (pause || messages.length < 2) return
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setInterval(() => {
      setCache(true)
      setTimeout(() => { setI(x => (x + 1) % messages.length); setCache(false) }, reduit ? 0 : 300)
    }, 7000)
    return () => clearInterval(t)
  }, [pause, messages.length])
  if (!messages.length) return null
  const m = messages[i % messages.length]
  const interne = m.lien?.startsWith('/') && !m.lien.startsWith('//')
  return (
    <div className="flash" aria-live="polite">
      <div className="wrap">
        <span className="plaque"><span>INFOS</span></span>
        <p className={`msg ${cache ? 'cache' : ''}`} style={{ margin: 0 }}>
          {m.texte}
          {m.lien && (interne
            ? <> <Link className="flash-lien" href={m.lien}>En savoir plus →</Link></>
            : <> <a className="flash-lien" href={m.lien} target="_blank" rel="noopener noreferrer">En savoir plus →</a></>)}
        </p>
        {messages.length > 1 && (
          <button aria-pressed={pause} aria-label="Mettre en pause les infos" onClick={() => setPause(p => !p)}>{pause ? 'LIRE' : 'PAUSE'}</button>
        )}
      </div>
    </div>
  )
}
