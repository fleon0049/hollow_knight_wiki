import { useEffect, useRef, useState } from 'react'
import TipoPill from './TipoPill'
import { apiFetch } from '../api/cliente'
import { infoTipo } from '../pokemon/tipos'
import {
  etiquetaStat,
  numeroPokedex,
  STAT_MAXIMO,
  type PokemonDetalle,
  type PokemonResumen,
} from '../pokemon/pokemon'

type DetallePokemonProps = {
  /** Lo que ya se sabe por el listado: se muestra mientras llega el detalle */
  pokemon: PokemonResumen
  onCerrar: () => void
}

const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })

export default function DetallePokemon({ pokemon, onCerrar }: DetallePokemonProps) {
  const dialogo = useRef<HTMLDialogElement>(null)
  // Para cerrar con un clic afuera solo si el clic también empezó afuera (y no al soltar una selección de texto)
  const empezoAfuera = useRef(false)
  const [detalle, setDetalle] = useState<PokemonDetalle | null>(null)
  const [error, setError] = useState('')

  // showModal() y no <dialog open>: así bloquea la página de atrás, cierra con Esc y devuelve el foco al cerrar
  useEffect(() => {
    dialogo.current?.showModal()
  }, [])

  useEffect(() => {
    let ignorar = false

    const cargar = async () => {
      try {
        const res = await apiFetch(`/api/pokemon/${pokemon.id}`).catch(() => null)
        if (!res) throw new Error('No se pudo conectar con el servidor.')
        if (!res.ok) {
          const cuerpo = (await res.json().catch(() => null)) as { error?: string } | null
          throw new Error(cuerpo?.error ?? 'No se pudo cargar el detalle.')
        }
        const data = (await res.json()) as PokemonDetalle
        if (!ignorar) setDetalle(data)
      } catch (err) {
        if (!ignorar) setError(err instanceof Error ? err.message : 'No se pudo cargar el detalle.')
      }
    }

    void cargar()

    return () => {
      ignorar = true
    }
  }, [pokemon.id])

  // Todas las formas de cerrar (botón, Esc, clic afuera) pasan por el evento "close" del <dialog>
  const cerrar = () => dialogo.current?.close()

  const tipos = detalle?.types ?? pokemon.types
  const colorBarras = infoTipo(tipos[0] ?? '').fondo
  const artwork = detalle?.artwork ?? null
  const total = detalle?.stats.reduce((suma, stat) => suma + stat.base, 0) ?? 0

  return (
    <dialog
      ref={dialogo}
      className="pokemon-dialog"
      aria-labelledby="detalle-titulo"
      onClose={onCerrar}
      onPointerDown={(e) => {
        empezoAfuera.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (empezoAfuera.current && e.target === e.currentTarget) cerrar()
      }}
    >
      <div className="pokemon-dialog-body">
        <button type="button" className="dialog-close" onClick={cerrar} aria-label="Cerrar">
          ×
        </button>

        <div className="dialog-imagen">
          {artwork ? (
            <img src={artwork} alt={pokemon.name} width={200} height={200} />
          ) : (
            <img src={detalle?.sprite ?? pokemon.sprite} alt={pokemon.name} width={96} height={96} />
          )}
        </div>

        <div className="pokemon-id">{numeroPokedex(pokemon.id)}</div>
        <h2 id="detalle-titulo">{pokemon.name}</h2>
        <div className="types">
          {tipos.map((nombre) => (
            <TipoPill key={nombre} tipo={nombre} />
          ))}
        </div>

        {!detalle && !error && <p className="status">Cargando detalle...</p>}
        {error && (
          <p role="alert" className="status error">
            {error}
          </p>
        )}

        {detalle && (
          <>
            <dl className="dialog-datos">
              <div>
                <dt>Altura</dt>
                <dd>{numero.format(detalle.heightM)} m</dd>
              </div>
              <div>
                <dt>Peso</dt>
                <dd>{numero.format(detalle.weightKg)} kg</dd>
              </div>
            </dl>

            <h3 className="dialog-subtitulo">Stats base</h3>
            <ul className="stat-list">
              {detalle.stats.map((stat) => (
                <li key={stat.name}>
                  <span>{etiquetaStat(stat.name)}</span>
                  <strong>{stat.base}</strong>
                  <span className="stat-bar" aria-hidden="true">
                    <span
                      style={{
                        width: `${Math.min(100, (stat.base / STAT_MAXIMO) * 100)}%`,
                        background: colorBarras,
                      }}
                    />
                  </span>
                </li>
              ))}
              <li className="stat-total">
                <span>Total</span>
                <strong>{total}</strong>
              </li>
            </ul>
          </>
        )}
      </div>
    </dialog>
  )
}
