'use client'
import { useActionState } from 'react'
import { connexion, type EtatAction } from '@/app/actions/admin'

export function FormulaireConnexion() {
  const [etat, action, enCours] = useActionState(connexion, { ok: false, message: '' } as EtatAction)
  return (
    <form action={action} style={{ display: 'grid', gap: 14 }}>
      <label htmlFor="pin" style={{ fontWeight: 600 }}>Code d’accès</label>
      <input id="pin" name="pin" type="password" inputMode="numeric" autoComplete="current-password" pattern="\d*" maxLength={12} required autoFocus />
      {etat.message && <p className="a-message erreur" role="alert">{etat.message}</p>}
      <button className="a-btn plein" type="submit" disabled={enCours}>{enCours ? 'Vérification…' : 'Entrer'}</button>
    </form>
  )
}
