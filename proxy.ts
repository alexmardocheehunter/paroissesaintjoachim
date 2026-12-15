import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_SESSION, jetonValide } from './lib/session'

// Vérification rapide de la session sur /admin. Chaque page et action admin
// revérifie la session côté serveur (exigerAdmin) : ce filtre n'est pas la seule barrière.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname === '/admin/connexion') return NextResponse.next()
  if (!(await jetonValide(req.cookies.get(COOKIE_SESSION)?.value))) {
    const url = req.nextUrl.clone()
    url.pathname = '/admin/connexion'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/admin', '/admin/:path*'] }
