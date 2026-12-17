export const FUSEAU = 'Africa/Abidjan'
export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

function d(valeur: string | Date): Date {
  if (valeur instanceof Date) return valeur
  // Une date seule (AAAA-MM-JJ) est lue à midi UTC pour éviter les décalages de jour.
  return /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? new Date(valeur + 'T12:00:00Z') : new Date(valeur)
}

export function dateLongue(v: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: FUSEAU }).format(d(v))
}
export function jourSemaine(v: string | Date): string {
  const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', timeZone: FUSEAU }).format(d(v))
  return s.charAt(0).toUpperCase() + s.slice(1)
}
export function jourNumero(v: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', timeZone: FUSEAU }).format(d(v))
}
export function moisCourt(v: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: FUSEAU }).format(d(v))
    .replace('.', '').toUpperCase().normalize('NFC')
}
/** "18 h 30" à partir d'une date ou d'une heure "18:30:00". */
export function heure(v: string | Date): string {
  let h: number, m: number
  if (typeof v === 'string' && /^\d{2}:\d{2}/.test(v)) { h = +v.slice(0, 2); m = +v.slice(3, 5) }
  else {
    const p = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: FUSEAU }).formatToParts(d(v))
    h = +(p.find(x => x.type === 'hour')?.value ?? 0); m = +(p.find(x => x.type === 'minute')?.value ?? 0)
  }
  return `${h} h ${String(m).padStart(2, '0')}`
}
/** Valeur d'un champ datetime-local (heure d'Abidjan = UTC). */
export function versChampDateHeure(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toISOString().slice(0, 16)
}

/** « 25 décembre 2026 · 12 photos », sans date si elle n'est pas connue. */
export function metaAlbum(date: string | null, n: number): string {
  return [date && dateLongue(date), `${n} photo${n > 1 ? 's' : ''}`].filter(Boolean).join(' · ')
}
