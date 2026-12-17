import type { Metadata, Viewport } from 'next'
import { Gelasio } from 'next/font/google'
import './globals.css'

// Le site est en Georgia (police système). Gelasio a les mêmes proportions et sert de
// secours sur les appareils sans Georgia (Android notamment).
const gelasio = Gelasio({ weight: ['400', '500', '700'], style: ['normal', 'italic'], subsets: ['latin'], variable: '--font-gelasio', display: 'swap' })

const site = process.env.NEXT_PUBLIC_SITE_URL?.trim()

export const metadata: Metadata = {
  metadataBase: site ? new URL(site) : undefined,
  title: { default: "Paroisse Saint Joachim · Angré Extension", template: '%s · Paroisse Saint Joachim' },
  description: "Paroisse catholique Saint Joachim d'Angré Extension, archidiocèse d'Abidjan : horaires des messes, annonces, agenda, sacrements, photos.",
  icons: { icon: '/logo-saint-joachim.png' },
  openGraph: { type: 'website', locale: 'fr_CI', siteName: 'Paroisse Saint Joachim' },
}

export const viewport: Viewport = { themeColor: '#6E2E14' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={gelasio.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
