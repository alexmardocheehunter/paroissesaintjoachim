import type { MetadataRoute } from 'next'
import { getAlbums, getArticles, getMouvements, getPages } from '@/lib/data'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000').replace(/\/$/, '')
  const [articles, mouvements, albums, pages] = await Promise.all([getArticles(500), getMouvements(), getAlbums(), getPages()])
  const fixes = ['', '/horaires', '/actualites', '/annonces', '/agenda', '/mouvements', '/photos', '/intention-de-messe', '/don', '/contact']
  return [
    ...fixes.map(f => ({ url: site + f })),
    ...pages.map(p => ({ url: `${site}/${p.slug}`, lastModified: p.mis_a_jour })),
    ...articles.map(a => ({ url: `${site}/actualites/${a.slug}`, lastModified: a.date_publication })),
    ...mouvements.map(m => ({ url: `${site}/mouvements/${m.slug}` })),
    ...albums.filter(a => a.nb_photos).map(a => ({ url: `${site}/photos/${a.slug}` })),
  ]
}
