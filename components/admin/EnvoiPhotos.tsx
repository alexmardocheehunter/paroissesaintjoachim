'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { enregistrerPhotos, preparerEnvois } from '@/app/actions/admin'
import { deposer, preparerImage } from '@/lib/compression'

const PAR_LOT = 20

export function EnvoiPhotos({ albumId }: { albumId: string }) {
  const router = useRouter()
  const [etat, setEtat] = useState<{ fait: number; total: number; erreurs: string[] } | null>(null)
  const [survol, setSurvol] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const enCours = etat !== null && etat.fait < etat.total

  async function envoyer(fichiers: File[]) {
    const images = fichiers.filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    if (!images.length) return
    const erreurs: string[] = []
    let fait = 0
    setEtat({ fait, total: images.length, erreurs })
    for (let i = 0; i < images.length; i += PAR_LOT) {
      const lot = images.slice(i, i + PAR_LOT)
      let envois
      try { envois = await preparerEnvois(albumId, lot.length) }
      catch (e) { erreurs.push(e instanceof Error ? e.message : 'Préparation impossible'); fait += lot.length; setEtat({ fait, total: images.length, erreurs: [...erreurs] }); continue }
      const reussies: { chemin: string; largeur: number; hauteur: number }[] = []
      // 3 envois en parallèle : raisonnable sur une connexion mobile.
      let k = 0
      await Promise.all(Array.from({ length: 3 }, async () => {
        while (k < lot.length) {
          const n = k++
          try {
            const img = await preparerImage(lot[n])
            await deposer(envois[n].urlMini, img.mini)
            await deposer(envois[n].urlGrande, img.grande)
            reussies.push({ chemin: envois[n].chemin, largeur: img.largeur, hauteur: img.hauteur })
          } catch (e) {
            erreurs.push(e instanceof Error ? e.message : `Échec : ${lot[n].name}`)
          }
          fait++
          setEtat({ fait, total: images.length, erreurs: [...erreurs] })
        }
      }))
      // Garder l'ordre de sélection
      reussies.sort((a, b) => envois.findIndex(x => x.chemin === a.chemin) - envois.findIndex(x => x.chemin === b.chemin))
      if (reussies.length) {
        try { await enregistrerPhotos(albumId, reussies) }
        catch (e) { erreurs.push(e instanceof Error ? e.message : 'Enregistrement impossible') }
      }
    }
    setEtat({ fait: images.length, total: images.length, erreurs })
    if (input.current) input.current.value = ''
    router.refresh()
  }

  return (
    <div className={`depot ${survol ? 'survol' : ''}`}
      onDragOver={e => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
      onDrop={e => { e.preventDefault(); setSurvol(false); if (!enCours) envoyer([...e.dataTransfer.files]) }}>
      <p><strong>Ajouter des photos</strong> : glissez-les ici ou</p>
      <label className={`a-btn plein ${enCours ? 'desactive' : ''}`}>
        Choisir des photos
        <input ref={input} type="file" accept="image/*" multiple hidden disabled={enCours} onChange={e => envoyer([...(e.target.files ?? [])])} />
      </label>
      <p className="aide">Les photos sont réduites (2000 px) et nettoyées de leurs données de localisation avant l’envoi. 60 photos maximum à la fois conseillé.</p>
      {etat && (
        <div role="status">
          <progress max={etat.total} value={etat.fait} /> {etat.fait} / {etat.total}
          {!enCours && etat.erreurs.length === 0 && <span> · Terminé</span>}
          {etat.erreurs.length > 0 && <ul className="erreurs">{etat.erreurs.map((x, i) => <li key={i}>{x}</li>)}</ul>}
        </div>
      )}
    </div>
  )
}
