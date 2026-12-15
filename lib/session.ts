// Jeton de session admin signé (HMAC-SHA256), vérifiable dans le proxy et côté serveur.
// Format : base64url(JSON {iat, exp}) + "." + base64url(signature)

export const COOKIE_SESSION = 'sj_admin'
export const DUREE_SESSION_S = 12 * 3600

const enc = new TextEncoder()

function b64url(buf: ArrayBuffer | Uint8Array): string {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function deB64url(s: string): Uint8Array {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4))
  return Uint8Array.from(t, c => c.charCodeAt(0))
}

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET?.trim()
  return s && s.length >= 32 ? s : null
}

async function cle(s: string) {
  return crypto.subtle.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function creerJeton(): Promise<string> {
  const s = secret()
  if (!s) throw new Error('ADMIN_SESSION_SECRET manquant ou trop court (32 caractères minimum)')
  const maintenant = Math.floor(Date.now() / 1000)
  const charge = b64url(enc.encode(JSON.stringify({ iat: maintenant, exp: maintenant + DUREE_SESSION_S })))
  const sig = await crypto.subtle.sign('HMAC', await cle(s), enc.encode(charge))
  return `${charge}.${b64url(sig)}`
}

export async function jetonValide(jeton: string | undefined | null): Promise<boolean> {
  const s = secret()
  if (!s || !jeton) return false
  const [charge, sig] = jeton.split('.')
  if (!charge || !sig) return false
  try {
    const ok = await crypto.subtle.verify('HMAC', await cle(s), deB64url(sig) as BufferSource, enc.encode(charge))
    if (!ok) return false
    const { exp } = JSON.parse(new TextDecoder().decode(deB64url(charge))) as { exp: number }
    return typeof exp === 'number' && exp > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}
