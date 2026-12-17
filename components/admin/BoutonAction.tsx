'use client'
import { useTransition } from 'react'

/** Bouton qui appelle une action serveur, avec confirmation facultative. */
export function BoutonAction({ action, confirmer, children, className = 'a-btn ligne' }: {
  action: () => Promise<unknown>; confirmer?: string; children: React.ReactNode; className?: string
}) {
  const [enCours, demarrer] = useTransition()
  return (
    <button type="button" className={className} disabled={enCours}
      onClick={() => { if (confirmer && !window.confirm(confirmer)) return; demarrer(async () => { await action() }) }}>
      {enCours ? '…' : children}
    </button>
  )
}
