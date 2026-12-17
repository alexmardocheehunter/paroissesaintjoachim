import { dateLongue, heure } from '@/lib/format'
import type { Champ } from '@/lib/ressources'

export function Cellule({ champ, valeur }: { champ: Champ | undefined; valeur: unknown }) {
  if (valeur === null || valeur === undefined || valeur === '') return <span className="aide">—</span>
  switch (champ?.type) {
    case 'case': return <span className={`pastille ${valeur ? 'oui' : 'non'}`}>{valeur ? 'Oui' : 'Non'}</span>
    case 'date': return <>{dateLongue(String(valeur))}</>
    case 'dateheure': return <>{dateLongue(String(valeur))} · {heure(String(valeur))}</>
    case 'heure': return <>{heure(String(valeur))}</>
    default: {
      const s = String(valeur)
      return <>{s.length > 90 ? s.slice(0, 90) + '…' : s}</>
    }
  }
}
