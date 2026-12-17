'use client'
import { useActionState } from 'react'
import { sauverRessource, type EtatAction } from '@/app/actions/admin'
import type { Champ } from '@/lib/ressources'
import { ChampImage } from './ChampImage'

const JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const initial: EtatAction = { ok: false, message: '' }

export function FormulaireRessource({ cle, id, champs, valeurs, urlBase, libelle = 'Enregistrer', resterSurPlace = false, compact = false }: {
  cle: string; id: string | null; champs: Champ[]; valeurs: Record<string, unknown>; urlBase: string
  libelle?: string; resterSurPlace?: boolean; compact?: boolean
}) {
  const [etat, action, enCours] = useActionState(sauverRessource, initial)
  const e = etat.erreurs ?? {}
  const val = (c: Champ) => {
    const v = valeurs[c.nom]
    if (v === undefined || v === null) return c.defaut ?? ''
    if (c.type === 'dateheure') return String(v).slice(0, 16)
    if (c.type === 'heure') return String(v).slice(0, 5)
    return v as string
  }
  return (
    <form action={action} className={`a-form ${compact ? 'compact' : ''}`}>
      <input type="hidden" name="_cle" value={cle} />
      <input type="hidden" name="_id" value={id ?? ''} />
      {resterSurPlace && <input type="hidden" name="_retour" value="reste" />}
      {champs.map(c => {
        const err = e[c.nom] ? <span className="erreur">{e[c.nom]}</span> : null
        const aide = c.aide ? <span className="aide">{c.aide}</span> : null
        const lbl = <>{c.label}{c.requis && <abbr title="obligatoire"> *</abbr>}</>
        switch (c.type) {
          case 'cache': return <input key={c.nom} type="hidden" name={c.nom} value={String(val(c))} />
          case 'case': return (
            <label key={c.nom} className="case"><input type="checkbox" name={c.nom} defaultChecked={Boolean(valeurs[c.nom] ?? c.defaut)} /> {c.label}{err}</label>
          )
          case 'image': return <div key={c.nom}><ChampImage nom={c.nom} valeur={(valeurs[c.nom] as string) ?? null} urlBase={urlBase} label={c.label} />{err}</div>
          case 'jours': {
            const js = (valeurs[c.nom] as number[] | undefined) ?? []
            return (
              <fieldset key={c.nom}><legend>{c.label}</legend>{aide}
                <div className="jours">{JOURS.map((j, i) => <label key={i}><input type="checkbox" name={c.nom} value={i} defaultChecked={js.includes(i)} /> {j}</label>)}</div>{err}
              </fieldset>
            )
          }
          case 'long': case 'riche': return (
            <label key={c.nom}>{lbl}{aide}<textarea name={c.nom} defaultValue={String(val(c))} maxLength={c.max} rows={c.type === 'riche' ? 14 : 4} aria-invalid={!!e[c.nom]} />{err}</label>
          )
          default: {
            const type = ({ texte: 'text', date: 'date', dateheure: 'datetime-local', nombre: 'number', heure: 'time', lien: 'text' } as Record<string, string>)[c.type] ?? 'text'
            return <label key={c.nom}>{lbl}{aide}<input type={type} name={c.nom} defaultValue={String(val(c))} maxLength={c.max} aria-invalid={!!e[c.nom]} />{err}</label>
          }
        }
      })}
      {etat.message && <p className={`a-message ${etat.ok ? '' : 'erreur'}`} role="status">{etat.message}</p>}
      <div><button className="a-btn plein" type="submit" disabled={enCours}>{enCours ? 'Enregistrement…' : libelle}</button></div>
    </form>
  )
}
