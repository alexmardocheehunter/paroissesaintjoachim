import { urlImage, urlMiniature } from '@/lib/supabase'

/** Bloc image : photo réelle si disponible, sinon le dégradé marron de la maquette. */
export function Photo({ chemin, alt = '', clair = false, mini = false, className = '', children, style, eager = false }: {
  chemin?: string | null; alt?: string; clair?: boolean; mini?: boolean; className?: string
  children?: React.ReactNode; style?: React.CSSProperties; eager?: boolean
}) {
  const src = mini ? urlMiniature(chemin) : urlImage(chemin)
  return (
    <div className={`ph ${clair ? 'clair' : ''} ${className}`.trim()} style={style}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      )}
      {children}
    </div>
  )
}
