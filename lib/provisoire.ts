// Repère les textes provisoires de la maquette (« à compléter », « à confirmer »)
// pour qu'ils ne s'affichent jamais chez le visiteur.

const MARQUE = /(?:^|[\s(\[])[àÀaA]\s+(?:compl[ée]ter|confirmer)\b/i

export function estProvisoire(texte: string | null | undefined): boolean {
  return !!texte && MARQUE.test(texte)
}

/**
 * Retire les mentions provisoires d'un texte : parenthèses ou crochets qui en contiennent,
 * puis les lignes qui en contiennent encore, puis les intertitres restés sans contenu.
 */
export function sansProvisoire(texte: string | null | undefined): string {
  if (!texte) return ''
  const s = texte.replace(/\r\n/g, '\n')
    .replace(/\s*\([^()\n]*\)/g, m => (MARQUE.test(m) ? '' : m))
    .replace(/\s*\[[^\]\n]*\]/g, m => (MARQUE.test(m) ? '' : m))
  const blocs = s.split(/\n{2,}/)
    .map(b => b.split('\n').filter(l => !MARQUE.test(l)).join('\n').trim())
    .filter(Boolean)
  return blocs
    .filter((b, i) => !(b.startsWith('## ') && (i === blocs.length - 1 || blocs[i + 1].startsWith('## '))))
    .join('\n\n')
}
