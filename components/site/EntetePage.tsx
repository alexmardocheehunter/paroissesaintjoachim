import Link from 'next/link'
import { Plaque } from './Plaque'

export function EntetePage({ plaque, titre, intro, fil }: {
  plaque: string; titre: React.ReactNode; intro?: string | null; fil?: { href: string; label: string }
}) {
  return (
    <div className="entete-page">
      <div className="wrap">
        {fil && <p className="fil"><Link href={fil.href}>← {fil.label}</Link></p>}
        <Plaque>{plaque}</Plaque>
        <h1>{titre}</h1>
        {intro && <p className="intro">{intro}</p>}
      </div>
    </div>
  )
}
