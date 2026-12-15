import type { Metadata, Viewport } from 'next'
import { Anton, Cormorant_Garamond, Source_Sans_3 } from 'next/font/google'
import './globals.css'

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton', display: 'swap' })
const cormorant = Cormorant_Garamond({ weight: ['500', '600'], style: 'italic', subsets: ['latin'], variable: '--font-cormorant', display: 'swap' })
const source = Source_Sans_3({ weight: ['400', '600', '700'], subsets: ['latin'], variable: '--font-source', display: 'swap' })

const site = process.env.NEXT_PUBLIC_SITE_URL?.trim()

export const metadata: Metadata = {
  metadataBase: site ? new URL(site) : undefined,
  title: { default: "Paroisse Saint Joachim · Angré Extension", template: '%s · Paroisse Saint Joachim' },
  description: "Paroisse catholique Saint Joachim d'Angré Extension, archidiocèse d'Abidjan : horaires des messes, annonces, agenda, sacrements, photos.",
  icons: { icon: '/logo-saint-joachim.png' },
  openGraph: { type: 'website', locale: 'fr_CI', siteName: 'Paroisse Saint Joachim' },
}

export const viewport: Viewport = { themeColor: '#5F2320' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${anton.variable} ${cormorant.variable} ${source.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
