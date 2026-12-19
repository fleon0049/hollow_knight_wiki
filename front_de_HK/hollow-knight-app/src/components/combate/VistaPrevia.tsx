import { useState } from 'react'
import TipoPill from '../TipoPill'
import { REGLAS, type Forma, type Formato, type PokemonCombate } from '../../combate/motor'

type VistaPreviaProps = {
  formato: Formato
  propios: PokemonCombate[]
  rivales: PokemonCombate[]
  nombreRival: string
  onConfirmar: (indices: number[]) => void
  onVolver: () => void
}

/** "charizard-mega-x" → "Mega X"; "garchomp-mega" → "Mega" */
function etiquetaCorta(mega: Forma): string {
  const letra = /-mega-([xyz])$/.exec(mega.nombre)?.[1]
  return letra ? `Mega ${letra.toUpperCase()}` : 'Mega'
}

function TarjetaPreview({ pokemon, orden }: { pokemon: PokemonCombate; orden?: number }) {
  const { forma, megas } = pokemon
  return (
    <>
      {orden !== undefined && <span className="preview-orden">{orden}</span>}
      {forma.sprites.frente ? (
        <img src={forma.sprites.frente} alt="" width={72} height={72} />
      ) : (
        <span className="preview-sin-imagen" />
      )}
      <span className="preview-nombre">{forma.etiqueta}</span>
      <span className="types">
        {forma.tipos.map((t) => (
          <TipoPill key={t} tipo={t} />
        ))}
      </span>
      {megas.length > 0 && (
        <span className="preview-mega" title={megas.map((m) => m.etiqueta).join(' / ')}>
          {megas.map(etiquetaCorta).join(' / ')}
        </span>
      )}
    </>
  )
}

export default function VistaPrevia({ formato, propios, rivales, nombreRival, onConfirmar, onVolver }: VistaPreviaProps) {
  const { elegir, activos } = REGLAS[formato]
  const [elegidos, setElegidos] = useState<number[]>([])
  const lleno = elegidos.length >= elegir

  const alternar = (i: number) =>
    setElegidos((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : prev.length < elegir ? [...prev, i] : prev,
    )

  return (
    <section className="vista-previa" aria-labelledby="vista-previa-titulo">
      <header className="vista-previa-header">
        <p className="eyebrow">{formato === 'individual' ? 'Individual · 1 vs 1' : 'Dobles · 2 vs 2'}</p>
        <h2 id="vista-previa-titulo">Vista previa de los equipos</h2>
        <p>
          Elegí {elegir} de tus {propios.length} Pokémon. El orden importa:{' '}
          {activos === 1 ? 'el primero sale al campo.' : 'los dos primeros salen al campo.'}
        </p>
      </header>

      <div className="vista-previa-equipos">
        <div className="preview-lado preview-jugador">
          <h3>Tu equipo</h3>
          <ul className="preview-grid">
            {propios.map((p, i) => {
              const orden = elegidos.indexOf(i)
              return (
                <li key={p.forma.nombre}>
                  <button
                    type="button"
                    className="preview-card"
                    aria-pressed={orden !== -1}
                    disabled={orden === -1 && lleno}
                    onClick={() => alternar(i)}
                  >
                    <TarjetaPreview pokemon={p} orden={orden === -1 ? undefined : orden + 1} />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="preview-vs" aria-hidden="true">
          VS
        </div>

        <div className="preview-lado preview-rival">
          <h3>{nombreRival}</h3>
          <ul className="preview-grid">
            {rivales.map((p) => (
              <li key={p.forma.nombre} className="preview-card">
                <TarjetaPreview pokemon={p} />
              </li>
            ))}
          </ul>
          <p className="combate-ayuda">La CPU también elige {elegir} sin mostrarte cuáles.</p>
        </div>
      </div>

      <footer className="vista-previa-footer">
        <button type="button" className="btn-secondary" onClick={onVolver}>
          Volver
        </button>
        <span className="preview-contador">
          {elegidos.length}/{elegir} elegidos
        </span>
        <button type="button" className="btn-primary" disabled={!lleno} onClick={() => onConfirmar(elegidos)}>
          ¡A combatir!
        </button>
      </footer>
    </section>
  )
}
