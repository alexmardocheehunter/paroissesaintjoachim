'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { actionFacebook } from '@/app/actions/facebook'

export function SynchroFacebook({ actif }: { actif: boolean }) {
  const router = useRouter()
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)
  const [enCours, demarrer] = useTransition()

  function lancer(mode: 'run' | 'latest') {
    setMessage(null)
    demarrer(async () => {
      try {
        const r = await actionFacebook(mode)
        setMessage({ ok: r.ok, texte: r.message })
      } catch {
        setMessage({ ok: false, texte: 'La synchronisation n’a pas abouti. Réessayez ou consultez la console Apify.' })
      } finally {
        router.refresh()
      }
    })
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="a-btn plein" disabled={enCours || !actif} onClick={() => lancer('run')}>
          {enCours ? 'Synchronisation en cours…' : 'Lancer une synchronisation'}
        </button>
        <button type="button" className="a-btn ligne" disabled={enCours || !actif} onClick={() => lancer('latest')}>
          Importer le dernier run réussi
        </button>
      </div>
      <p className="aide" style={{ margin: '8px 0 0' }}>
        Le premier bouton lance une collecte Apify (jusqu’à une minute) puis importe les nouvelles publications.
        Le second récupère le dernier run déjà terminé, sans nouvelle collecte.
      </p>
      {!actif && <p className="aide" style={{ marginTop: 8 }}>Renseignez <code>APIFY_TOKEN</code> pour activer la synchronisation.</p>}
      {message && <p className={`a-message ${message.ok ? '' : 'erreur'}`} role="status" style={{ marginTop: 12 }}>{message.texte}</p>}
    </div>
  )
}
