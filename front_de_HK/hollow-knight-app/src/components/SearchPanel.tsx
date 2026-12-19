import type { ReactNode } from 'react'
import Panel from './Panel'

type SearchPanelProps = {
  eyebrow?: string
  titulo: string
  nivel?: 'h1' | 'h2'
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel: string
  children?: ReactNode
}

export default function SearchPanel({
  eyebrow,
  titulo,
  nivel,
  value,
  onChange,
  placeholder,
  ariaLabel,
  children,
}: SearchPanelProps) {
  return (
    <Panel eyebrow={eyebrow} titulo={titulo} nivel={nivel} className="search-panel">
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {children}
    </Panel>
  )
}
