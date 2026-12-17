'use client'
import { useState } from 'react'

// Calcule l'empreinte du PIN dans le navigateur (PBKDF2-SHA256). Le PIN n'est envoyé nulle part.
const ITERATIONS = 600000
const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export function CreerEmpreinte() {
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [res, setRes] = useState('')
  const [err, setErr] = useState('')
  const [enCours, setEnCours] = useState(false)

  async function calculer(e: React.FormEvent) {
    e.preventDefault(); setRes(''); setErr('')
    if (!/^\d{6,12}$/.test(pin)) return setErr('Le code doit avoir de 6 à 12 chiffres.')
    if (pin !== pin2) return setErr('Les deux codes ne sont pas identiques.')
    setEnCours(true)
    const sel = crypto.getRandomValues(new Uint8Array(16))
    const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: ITERATIONS }, cle, 256)
    setRes(`pbkdf2:sha256:${ITERATIONS}:${b64url(sel)}:${b64url(bits)}`)
    setPin(''); setPin2(''); setEnCours(false)
  }

  return (
    <form onSubmit={calculer} style={{ display: 'grid', gap: 10, textAlign: 'left' }}>
      <p className="aide" style={{ margin: 0 }}>Choisissez le code d’accès (6 à 12 chiffres). Il reste sur cet appareil : seule son empreinte est affichée, à copier dans Vercel.</p>
      <input type="password" inputMode="numeric" autoComplete="new-password" placeholder="Code" value={pin} onChange={e => setPin(e.target.value)} aria-label="Nouveau code" />
      <input type="password" inputMode="numeric" autoComplete="new-password" placeholder="Confirmer le code" value={pin2} onChange={e => setPin2(e.target.value)} aria-label="Confirmer le code" />
      {err && <p className="a-message erreur">{err}</p>}
      <button className="a-btn plein" type="submit" disabled={enCours}>{enCours ? 'Calcul…' : 'Créer l’empreinte'}</button>
      {res && (
        <div style={{ display: 'grid', gap: 6 }}>
          <label style={{ fontWeight: 600 }}>Valeur de ADMIN_PIN_HASH
            <textarea readOnly value={res} rows={3} style={{ width: '100%', font: '13px monospace' }} onFocus={e => e.target.select()} />
          </label>
          <button type="button" className="a-btn ligne" onClick={() => navigator.clipboard?.writeText(res)}>Copier</button>
          <p className="aide" style={{ margin: 0 }}>Dans Vercel : Settings › Environment Variables › ADMIN_PIN_HASH, collez cette valeur, puis redéployez.</p>
        </div>
      )}
    </form>
  )
}
