'use client'
import { useActionState } from 'react'
import { envoyerIntention, type EtatFormulaire } from '@/app/actions/public'

const initial: EtatFormulaire = { ok: false, message: '' }

export function FormulaireIntention({ messes }: { messes: string[] }) {
  const [etat, action, enCours] = useActionState(envoyerIntention, initial)
  if (etat.ok) return <p className="message" role="status">{etat.message}</p>
  const e = etat.erreurs ?? {}
  const err = (k: string) => e[k] ? <span className="aide" style={{ color: '#A3201B' }} id={`err-${k}`}>{e[k]}</span> : null
  return (
    <form action={action} className="formulaire" noValidate>
      {etat.message && <p className="message erreur" role="alert">{etat.message}</p>}
      <label>Votre nom<input name="nom" autoComplete="name" required maxLength={120} aria-invalid={!!e.nom} aria-describedby={e.nom ? 'err-nom' : undefined} />{err('nom')}</label>
      <label>Téléphone<span className="aide">Pour confirmer la date et l’offrande.</span><input name="telephone" type="tel" autoComplete="tel" required maxLength={30} aria-invalid={!!e.telephone} />{err('telephone')}</label>
      <label>E-mail (facultatif)<input name="email" type="email" autoComplete="email" maxLength={160} aria-invalid={!!e.email} />{err('email')}</label>
      <label>Intention<span className="aide">Par exemple : « Pour le repos de l’âme de… », « Action de grâce pour… »</span>
        <textarea name="intention" required maxLength={1000} aria-invalid={!!e.intention} />{err('intention')}</label>
      <label>Date souhaitée (facultatif)<input name="date_souhaitee" type="date" /></label>
      <label>Messe souhaitée (facultatif)
        <select name="messe_souhaitee" defaultValue="">
          <option value="">Indifférent</option>
          {messes.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      <div className="piege" aria-hidden="true"><label>Ne pas remplir<input name="site_web" tabIndex={-1} autoComplete="off" /></label></div>
      <p className="aide" style={{ fontSize: 14, color: 'var(--encre-douce)', margin: 0 }}>Vos coordonnées servent uniquement au secrétariat de la paroisse.</p>
      <div><button className="btn btn-plein" type="submit" disabled={enCours}>{enCours ? 'Envoi…' : 'Envoyer la demande'}</button></div>
    </form>
  )
}
