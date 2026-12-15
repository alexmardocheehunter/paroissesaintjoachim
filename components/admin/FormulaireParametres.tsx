'use client'
import { useActionState } from 'react'
import { sauverParametres, type EtatAction } from '@/app/actions/admin'
import { ChampImage } from './ChampImage'

export type ChampParam = { nom: string; label: string; type?: 'texte' | 'long' | 'image'; aide?: string }

export function FormulaireParametres({ cle, champs, valeurs, urlBase }: {
  cle: 'paroisse' | 'accueil' | 'cure' | 'saint' | 'don'; champs: ChampParam[]; valeurs: Record<string, string>; urlBase: string
}) {
  const [etat, action, enCours] = useActionState(sauverParametres, { ok: false, message: '' } as EtatAction)
  const e = etat.erreurs ?? {}
  return (
    <form action={action} className="a-form">
      <input type="hidden" name="_cle" value={cle} />
      {champs.map(c => {
        const err = e[c.nom] && <span className="erreur">{e[c.nom]}</span>
        if (c.type === 'image') return <div key={c.nom}><ChampImage nom={c.nom} valeur={valeurs[c.nom] || null} urlBase={urlBase} label={c.label} />{err}</div>
        return (
          <label key={c.nom}>{c.label}{c.aide && <span className="aide">{c.aide}</span>}
            {c.type === 'long'
              ? <textarea name={c.nom} defaultValue={valeurs[c.nom] ?? ''} rows={4} aria-invalid={!!e[c.nom]} />
              : <input name={c.nom} defaultValue={valeurs[c.nom] ?? ''} aria-invalid={!!e[c.nom]} />}
            {err}
          </label>
        )
      })}
      {etat.message && <p className={`a-message ${etat.ok ? '' : 'erreur'}`} role="status">{etat.message}</p>}
      <div><button className="a-btn plein" type="submit" disabled={enCours}>{enCours ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    </form>
  )
}
