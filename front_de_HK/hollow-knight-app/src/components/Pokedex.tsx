import { useEffect, useMemo, useState } from 'react'
import SearchPanel from './SearchPanel'
import { apiFetch } from '../api/cliente'

type Pokemon = {
  id?: number | null
  name: string
  height?: number
  weight?: number
  types?: Array<{ type?: { name?: string } }>
  stats?: Array<{ baseStat?: number; stat?: { name?: string } }>
}

export default function Pokedex() {
  const [query, setQuery] = useState('')
  const [pokemons, setPokemons] = useState<Pokemon[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignorar = false

    const fetchPokemons = async () => {
      try {
        const response = await apiFetch('/api/pokemon')

        if (!response.ok) {
          throw new Error('No se pudo cargar la lista de Pokémon.')
        }

        const data = (await response.json()) as Pokemon[]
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

  const filteredPokemons = useMemo(() => {
    const value = query.trim().toLowerCase()

    if (!value) {
      return pokemons
    }

    return pokemons.filter((pokemon) => {
      const name = pokemon.name?.toLowerCase() ?? ''
      const id = pokemon.id != null ? String(pokemon.id) : ''
      return name.includes(value) || id.includes(value)
    })
  }, [pokemons, query])

  return (
    <>
      <SearchPanel
        eyebrow="Pokédex"
        titulo="Buscar Pokémon"
        value={query}
        onChange={setQuery}
        placeholder="Escribe el nombre o ID del Pokémon"
        ariaLabel="Buscar Pokémon"
      />

      {loading && <p className="status">Cargando Pokémon...</p>}
      {error && <p className="status error">{error}</p>}

      {!loading && !error && filteredPokemons.length === 0 && (
        <p className="status">No se encontraron resultados.</p>
      )}

      <section className="pokemon-grid">
        {filteredPokemons.map((pokemon) => (
          // El listado de la PokeAPI solo trae el nombre (sin id), así que usamos el nombre como key
          <article key={pokemon.id ?? pokemon.name} className="pokemon-card">
            {pokemon.id != null && <div className="pokemon-id">#{pokemon.id}</div>}
            <h2>{pokemon.name}</h2>
            <div className="meta">
              <span>Altura: {pokemon.height ?? 0}</span>
              <span>Peso: {pokemon.weight ?? 0}</span>
            </div>
            <div className="types">
              {(pokemon.types ?? []).map((typeSlot, index) => (
                <span key={`${pokemon.name}-${typeSlot.type?.name ?? index}`} className="type-pill">
                  {typeSlot.type?.name ?? 'unknown'}
                </span>
              ))}
            </div>
            <div className="stats">
              {(pokemon.stats ?? []).slice(0, 3).map((stat, index) => (
                <div key={`${pokemon.name}-stat-${index}`} className="stat-row">
                  <span>{stat.stat?.name ?? 'stat'}</span>
                  <strong>{stat.baseStat ?? 0}</strong>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
    </>
  )
}
