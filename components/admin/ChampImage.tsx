'use client'
import { useRef, useState } from 'react'
import { preparerEnvois } from '@/app/actions/admin'
import { deposer, preparerImage } from '@/lib/compression'

export function ChampImage({ nom, valeur, urlBase, label }: { nom: string; valeur: string | null; urlBase: string; label: string }) {
  const [chemin, setChemin] = useState(valeur ?? '')
  const [etat, setEtat] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const mini = chemin.replace(/\.jpg$/, '-mini.jpg')
  const apercu = chemin ? (chemin.startsWith('/') ? mini : `${urlBase}/${mini}`) : null

  async function choisir(f: File | undefined) {
    if (!f) return
    try {
      setEtat('Préparation…')
      const img = await preparerImage(f)
      const [envoi] = await preparerEnvois(null, 1)
      setEtat('Envoi…')
      await deposer(envoi.urlMini, img.mini)
      await deposer(envoi.urlGrande, img.grande)
      setChemin(envoi.chemin)
      setEtat('Photo prête. Pensez à enregistrer.')
    } catch (e) {
      setEtat(e instanceof Error ? e.message : 'Échec de l’envoi')
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="champ-image">
      <span className="lbl">{label}</span>
      <input type="hidden" name={nom} value={chemin} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {apercu ? <img src={apercu} alt="" /> : <div className="sans-image">Aucune photo</div>}
      <div className="boutons">
        <label className="a-btn">
          {chemin ? 'Changer la photo' : 'Choisir une photo'}
          <input ref={input} type="file" accept="image/*" hidden onChange={e => choisir(e.target.files?.[0])} />
        </label>
        {chemin && <button type="button" className="a-btn ligne" onClick={() => { setChemin(''); setEtat('Photo retirée. Pensez à enregistrer.') }}>Retirer</button>}
      </div>
      {etat && <p className="aide" role="status">{etat}</p>}
    </div>
  )
}
