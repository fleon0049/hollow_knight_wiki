import { infoTipo } from '../pokemon/tipos'

export default function TipoPill({ tipo }: { tipo: string }) {
  const { etiqueta, fondo, texto } = infoTipo(tipo)
  return (
    <span className="type-pill" style={{ background: fondo, color: texto }}>
      {etiqueta}
    </span>
  )
}
