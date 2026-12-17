import { Fragment, type ReactNode } from 'react'
import { sansProvisoire } from './provisoire'

// Mise en forme simple et sûre du texte saisi dans l'admin (aucun HTML interprété) :
//   ## Titre        -> intertitre
//   - élément       -> liste à puces
//   **gras**        -> gras
//   [texte](https://...) -> lien (http, https, mailto, tel)
//   ![légende](/photos/dossier/01.jpg) seul sur sa ligne -> photo livrée avec le site
//   ligne vide      -> nouveau paragraphe

function enLigne(texte: string, cle: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(((?:https?:\/\/|mailto:|tel:)[^\s)]+)\)/g
  let dernier = 0, m: RegExpExecArray | null, i = 0
  while ((m = re.exec(texte))) {
    if (m.index > dernier) out.push(texte.slice(dernier, m.index))
    if (m[1]) out.push(<strong key={`${cle}-${i++}`}>{m[1]}</strong>)
    else {
      const externe = m[3].startsWith('http')
      out.push(<a key={`${cle}-${i++}`} href={m[3]} {...(externe ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{m[2]}</a>)
    }
    dernier = m.index + m[0].length
  }
  if (dernier < texte.length) out.push(texte.slice(dernier))
  return out
}

export function TexteRiche({ texte: brut }: { texte: string | null | undefined }) {
  const texte = sansProvisoire(brut)
  if (!texte) return null
  const blocs = texte.replace(/\r\n/g, '\n').split(/\n{2,}/)
  return (
    <div className="texte-riche">
      {blocs.map((bloc, b) => {
        const lignes = bloc.split('\n').filter(l => l.trim() !== '')
        if (!lignes.length) return null
        const image = lignes.length === 1 ? /^!\[([^\]]*)\]\((\/photos\/[a-z0-9-]+\/[0-9]{2}\.jpg)\)$/.exec(lignes[0].trim()) : null
        if (image) return (
          <figure key={b} className="texte-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image[2]} alt={image[1]} loading="lazy" decoding="async" />
            {image[1] && <figcaption>{image[1]}</figcaption>}
          </figure>
        )
        if (lignes.length === 1 && lignes[0].startsWith('## '))
          return <h2 key={b}>{enLigne(lignes[0].slice(3), `h${b}`)}</h2>
        if (lignes.every(l => /^[-•]\s/.test(l)))
          return <ul key={b}>{lignes.map((l, i) => <li key={i}>{enLigne(l.replace(/^[-•]\s/, ''), `l${b}-${i}`)}</li>)}</ul>
        return (
          <Fragment key={b}>
            {lignes[0].startsWith('## ') && <h2>{enLigne(lignes.shift()!.slice(3), `h${b}`)}</h2>}
            <p>{lignes.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{enLigne(l, `p${b}-${i}`)}</Fragment>)}</p>
          </Fragment>
        )
      })}
    </div>
  )
}
