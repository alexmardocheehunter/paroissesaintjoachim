// Calcul du temps liturgique (rite romain), repris de la maquette.
const J = 864e5
const jour = (y: number, m: number, d: number) => new Date(y, m, d)
const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export function paques(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1
  return jour(y, mo - 1, da)
}
function avent1(y: number) { const n = jour(y, 11, 25), w = n.getDay(); return plus(plus(n, -(w === 0 ? 7 : w)), -21) }
function bapteme(y: number) { const e = jour(y, 0, 6), w = e.getDay(); return plus(e, w === 0 ? 7 : 7 - w) }

export type TempsLiturgique = { nom: string; fond: string; texte: string; clair: boolean; detail: string }

export function tempsLiturgique(now: Date): TempsLiturgique {
  const d = jour(now.getFullYear(), now.getMonth(), now.getDate()), y = d.getFullYear()
  const a1 = avent1(y), fin = d >= a1 ? y + 1 : y, cycle = ['C', 'A', 'B'][fin % 3]
  const P = paques(y), cendres = plus(P, -46), pente = plus(P, 49), noel = jour(y, 11, 25)
  const sem = (a: Date) => Math.floor((+d - +a) / J / 7) + 1
  let r: { nom: string; fond: string; texte: string; clair?: boolean; sem?: number | null } =
    { nom: 'Temps ordinaire', fond: '#2F6B3A', texte: '#fff', sem: null }
  if (d >= a1 && d < noel) {
    r = { nom: "Temps de l'Avent", fond: '#5B2A7A', texte: '#fff', sem: sem(a1) }
    if (+d === +plus(a1, 14)) { r.nom = "3e dimanche de l'Avent (Gaudete)"; r.fond = '#C9849A'; r.texte = '#1F1A17' }
  } else if (d >= noel || d <= bapteme(y)) {
    r = { nom: 'Temps de Noël', fond: '#FFFFFF', texte: '#1F1A17', clair: true }
  } else if (d >= cendres && d < P) {
    r = { nom: d < plus(P, -7) ? 'Temps du Carême' : 'Semaine sainte', fond: '#5B2A7A', texte: '#fff',
      sem: d >= plus(P, -42) && d < plus(P, -7) ? sem(plus(P, -42)) : null }
    if (+d === +plus(P, -21)) { r.nom = '4e dimanche de Carême (Laetare)'; r.fond = '#C9849A'; r.texte = '#1F1A17' }
  } else if (+d === +pente) {
    r = { nom: 'Pentecôte', fond: '#A3201B', texte: '#fff' }
  } else if (d >= P && d < pente) {
    r = { nom: 'Temps pascal', fond: '#FFFFFF', texte: '#1F1A17', clair: true, sem: sem(P) }
  }
  return { nom: r.nom, fond: r.fond, texte: r.texte, clair: !!r.clair, detail: ' · Année ' + cycle + (r.sem ? ' · Semaine ' + r.sem : '') }
}
