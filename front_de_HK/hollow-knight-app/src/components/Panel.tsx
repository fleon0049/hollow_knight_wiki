import type { ReactNode } from 'react'

type PanelProps = {
  eyebrow?: string
  titulo: string
  nivel?: 'h1' | 'h2'
  className?: string
  children?: ReactNode
}

export default function Panel({
  eyebrow,
  titulo,
  nivel = 'h1',
  className = '',
  children,
}: PanelProps) {
  const Titulo = nivel

  return (
    <section className={`panel ${className}`.trim()}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Titulo>{titulo}</Titulo>
      {children}
    </section>
  )
}
