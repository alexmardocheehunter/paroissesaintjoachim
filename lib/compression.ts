// Côté navigateur : redimensionne une photo, la convertit en JPEG et supprime les métadonnées
// (dont la position GPS) avant l'envoi.

export type ImagePrete = { grande: Blob; mini: Blob; largeur: number; hauteur: number }

async function versBlob(source: CanvasImageSource, w: number, h: number, max: number, qualite: number) {
  const r = Math.min(1, max / Math.max(w, h))
  const cw = Math.round(w * r), ch = Math.round(h * r)
  const canvas = document.createElement('canvas')
  canvas.width = cw; canvas.height = ch
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch)
  ctx.drawImage(source, 0, 0, cw, ch)
  const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', qualite))
  if (!blob) throw new Error('Conversion impossible')
  return { blob, cw, ch }
}

export async function preparerImage(fichier: File): Promise<ImagePrete> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(fichier, { imageOrientation: 'from-image' })
  } catch {
    throw new Error(`« ${fichier.name} » n’est pas une image lisible par ce navigateur (format HEIC ? essayez depuis Safari ou convertissez en JPEG).`)
  }
  const g = await versBlob(bitmap, bitmap.width, bitmap.height, 2000, 0.82)
  const m = await versBlob(bitmap, bitmap.width, bitmap.height, 640, 0.78)
  bitmap.close()
  return { grande: g.blob, mini: m.blob, largeur: g.cw, hauteur: g.ch }
}

export async function deposer(url: string, blob: Blob) {
  const r = await fetch(url, {
    method: 'PUT', body: blob,
    headers: { 'content-type': 'image/jpeg', 'cache-control': 'max-age=31536000', 'x-upsert': 'false' },
  })
  if (!r.ok) throw new Error(`Envoi refusé (${r.status})`)
}
