export function Plaque({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <span className={`plaque ${className}`.trim()}><span>{children}</span></span>
}

export function Titre({ plaque, avant, accent, apres, id, as = 'h2' }: {
  plaque: string; avant?: string; accent: string; apres?: string; id?: string; as?: 'h1' | 'h2'
}) {
  const H = as
  return (
    <div>
      <Plaque>{plaque}</Plaque>
      <H className="titre-section" id={id}>{avant}{avant ? ' ' : ''}<em>{accent}</em>{apres ? ' ' + apres : ''}</H>
    </div>
  )
}
