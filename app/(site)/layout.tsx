import { EnTete } from '@/components/site/EnTete'
import { InfosFlash } from '@/components/site/InfosFlash'
import { Liturgie } from '@/components/site/Liturgie'
import { Pied } from '@/components/site/Pied'
import { Revelation } from '@/components/site/Revelation'
import { getHoraires, getInfosFlash, getParametres } from '@/lib/data'
import { tempsLiturgique } from '@/lib/liturgie'

export const revalidate = 300

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [p, flash, groupes] = await Promise.all([getParametres(), getInfosFlash(), getHoraires()])
  return (
    <>
      <a className="lien-evitement" href="#contenu">Aller au contenu</a>
      <Liturgie initial={tempsLiturgique(new Date())} />
      <EnTete nom={p.paroisse.nom} lieu={p.paroisse.lieu} telephone={p.paroisse.telephone} />
      <InfosFlash messages={flash.map(f => ({ texte: f.message, lien: f.lien ?? null }))} />
      <main id="contenu">{children}</main>
      <Pied p={p.paroisse} groupes={groupes} />
      <Revelation />
    </>
  )
}
