import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import DetallePokemon from './DetallePokemon'
import SearchPanel from './SearchPanel'
import TipoPill from './TipoPill'
import { apiFetch } from '../api/cliente'
import { numeroPokedex, type PokemonResumen } from '../pokemon/pokemon'
import { infoTipo, ordenarTipos } from '../pokemon/tipos'

// Cuántas tarjetas se agregan cada vez: son más de mil Pokémon y no conviene dibujarlos todos juntos
const PAGINA = 60
// Ningún Pokémon tiene más de dos tipos
const MAX_TIPOS = 2

/** "#25", "0025" o "Mr Mime" → "25", "25", "mr-mime" (los nombres de la PokeAPI usan guiones). */
function normalizarBusqueda(texto: string): string {
  const valor = texto.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-')
  return /^\d+$/.test(valor) ? String(Number(valor)) : valor
}

export default function Pokedex() {
  const [query, setQuery] = useState('')
  const [tipos, setTipos] = useState<string[]>([])
  const [limite, setLimite] = useState(PAGINA)
  const [seleccionado, setSeleccionado] = useState<PokemonResumen | null>(null)
  const [pokemons, setPokemons] = useState<PokemonResumen[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignorar = false

    const fetchPokemons = async () => {
      try {
        const response = await apiFetch('/api/pokemon')

        if (!response.ok) {
          const cuerpo = (await response.json().catch(() => null)) as { error?: string } | null
          throw new Error(cuerpo?.error ?? 'No se pudo cargar la lista de Pokémon.')
        }

        const data = (await response.json()) as PokemonResumen[]
        if (!ignorar) setPokemons(data)
      } catch (err) {
        if (!ignorar) setError(err instanceof Error ? err.message : 'Error al cargar los Pokémon.')
      } finally {
        if (!ignorar) setLoading(false)
      }
    }

    void fetchPokemons()

    return () => {
      ignorar = true
    }
  }, [])

  const tiposDisponibles = useMemo(
    () => ordenarTipos(new Set(pokemons.flatMap((pokemon) => pokemon.types))),
    [pokemons],
  )

  const filteredPokemons = useMemo(() => {
    const value = normalizarBusqueda(query)

    return pokemons.filter((pokemon) => {
      // Con dos tipos elegidos, el Pokémon tiene que tener los dos
      if (!tipos.every((tipo) => pokemon.types.includes(tipo))) return false
      if (!value) return true
      return pokemon.name.includes(value) || String(pokemon.id).includes(value)
    })
  }, [pokemons, query, tipos])

  // Al cambiar el filtro se vuelve a la primera página (se hace acá y no en un efecto)
  const cambiarBusqueda = (valor: string) => {
    setQuery(valor)
    setLimite(PAGINA)
  }

  const alternarTipo = (nombre: string) => {
    setTipos((actuales) => {
      if (actuales.includes(nombre)) return actuales.filter((tipo) => tipo !== nombre)
      return actuales.length < MAX_TIPOS ? [...actuales, nombre] : actuales
    })
    setLimite(PAGINA)
  }

  const limpiarTipos = () => {
    setTipos([])
    setLimite(PAGINA)
  }

  const visibles = filteredPokemons.slice(0, limite)
  const restantes = filteredPokemons.length - visibles.length

  return (
    <>
      <SearchPanel
        eyebrow="Pokédex"
        titulo="Buscar Pokémon"
        value={query}
        onChange={cambiarBusqueda}
        placeholder="Escribe el nombre o número del Pokémon"
        ariaLabel="Buscar Pokémon"
      >
        {tiposDisponibles.length > 0 && (
          <div className="type-filter" role="group" aria-label={`Filtrar por tipo (hasta ${MAX_TIPOS})`}>
            <button
              type="button"
              className="type-chip"
              aria-pressed={tipos.length === 0}
              onClick={limpiarTipos}
            >
              Todos
            </button>
            {tiposDisponibles.map((nombre) => {
              const { etiqueta, fondo, texto } = infoTipo(nombre)
              const elegido = tipos.includes(nombre)
              const colores = { '--tipo-fondo': fondo, '--tipo-texto': texto } as CSSProperties
              return (
                <button
                  key={nombre}
                  type="button"
                  className="type-chip"
                  style={colores}
                  aria-pressed={elegido}
                  disabled={!elegido && tipos.length >= MAX_TIPOS}
                  onClick={() => alternarTipo(nombre)}
                >
                  {etiqueta}
                </button>
              )
            })}
          </div>
        )}
      </SearchPanel>

      {loading && <p className="status">Cargando Pokémon...</p>}
      {error && <p className="status error">{error}</p>}

      {!loading && !error && (
        <p className="status" aria-live="polite">
          {filteredPokemons.length === 0
            ? 'No se encontraron resultados.'
            : `${filteredPokemons.length} Pokémon${restantes > 0 ? ` · mostrando ${visibles.length}` : ''}`}
        </p>
      )}

      <section className="pokemon-grid">
        {visibles.map((pokemon) => (
          <article key={pokemon.id} className="pokemon-card">
            <img
              className="pokemon-sprite"
              src={pokemon.sprite}
              alt={pokemon.name}
              width={96}
              height={96}
              loading="lazy"
              decoding="async"
            />
            <div className="pokemon-id">{numeroPokedex(pokemon.id)}</div>
            <h2>
              {/* El botón ocupa toda la tarjeta (ver .card-button::after) */}
              <button
                type="button"
                className="card-button"
                aria-haspopup="dialog"
                onClick={() => setSeleccionado(pokemon)}
              >
                {pokemon.name}
              </button>
            </h2>
            <div className="types">
              {pokemon.types.map((nombre) => (
                <TipoPill key={nombre} tipo={nombre} />
              ))}
            </div>
          </article>
        ))}
      </section>

      {restantes > 0 && (
        <div className="load-more">
          <button type="button" className="btn-primary" onClick={() => setLimite((n) => n + PAGINA)}>
            Ver más ({restantes} restantes)
          </button>
        </div>
      )}

      {seleccionado && (
        <DetallePokemon
          key={seleccionado.id}
          pokemon={seleccionado}
          onCerrar={() => setSeleccionado(null)}
        />
      )}
    </>
  )
}
