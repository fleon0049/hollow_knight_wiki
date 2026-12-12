import { useCallback, useEffect, useState, type FormEvent } from 'react'
import SearchPanel from './SearchPanel'

const API_EQUIPOS = 'http://localhost:8080/api/equipos'
const MAX_POKEMON = 6

type PokemonEnEquipo = { nombre: string; sprite: string | null; tipo: string | null }
type Equipo = { id: number; nombre: string; entrenador: string; pokemones: PokemonEnEquipo[] }
type PokemonElegido = { nombre: string; sprite: string | null }

type PokeApiRespuesta = {
  name: string
  sprites: { front_default: string | null }
}

async function buscarPokemon(nombre: string): Promise<PokemonElegido> {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${nombre}`)
  if (!res.ok) throw new Error(`No encontramos "${nombre}" en la PokeAPI`)
  const data = (await res.json()) as PokeApiRespuesta
  return { nombre: data.name, sprite: data.sprites.front_default }
}

type Props = { entrenador: string }

export default function Team({ entrenador }: Props) {
  const [nombreEquipo, setNombreEquipo] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [elegidos, setElegidos] = useState<PokemonElegido[]>([])
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [buscando, setBuscando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  // Se usa después de guardar un equipo (no dentro de un efecto)
  const cargarEquipos = useCallback(async () => {
    try {
      const res = await fetch(`${API_EQUIPOS}?entrenador=${encodeURIComponent(entrenador)}`)
      if (!res.ok) throw new Error('No se pudieron cargar tus equipos')
      setEquipos((await res.json()) as Equipo[])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }, [entrenador])

  // Carga inicial: el efecto solo sincroniza con la API.
  // Los setState ocurren cuando llega la respuesta, no de forma sincrónica.
  useEffect(() => {
    let ignorar = false

    const cargarInicial = async () => {
      try {
        const res = await fetch(`${API_EQUIPOS}?entrenador=${encodeURIComponent(entrenador)}`)
        if (!res.ok) throw new Error('No se pudieron cargar tus equipos')
        const data = (await res.json()) as Equipo[]
        if (!ignorar) setEquipos(data)
      } catch (err) {
        if (!ignorar) setError(err instanceof Error ? err.message : 'Error desconocido')
      }
    }

    cargarInicial()

    // Si el componente se desmonta o cambia el entrenador antes de que llegue
    // la respuesta, ignoramos el resultado viejo
    return () => {
      ignorar = true
    }
  }, [entrenador])

  const agregarPokemon = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setMensaje(null)

    const nombre = busqueda.trim().toLowerCase()
    if (!nombre) return

    if (elegidos.length >= MAX_POKEMON) {
      setError(`Un equipo puede tener hasta ${MAX_POKEMON} Pokémon`)
      return
    }

    setBuscando(true)
    try {
      const pokemon = await buscarPokemon(nombre)
      if (elegidos.some((p) => p.nombre === pokemon.nombre)) {
        setError(`${pokemon.nombre} ya está en el equipo`)
        return
      }
      setElegidos((prev) => [...prev, pokemon])
      setBusqueda('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setBuscando(false)
    }
  }

  const quitarPokemon = (nombre: string) => {
    setElegidos((prev) => prev.filter((p) => p.nombre !== nombre))
  }

  const guardarEquipo = async () => {
    setError(null)
    setMensaje(null)

    if (!nombreEquipo.trim()) {
      setError('Ponele un nombre al equipo')
      return
    }
    if (elegidos.length === 0) {
      setError('Agregá al menos un Pokémon')
      return
    }

    setGuardando(true)
    try {
      const res = await fetch(API_EQUIPOS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreEquipo.trim(),
          entrenador,
          pokemones: elegidos.map((p) => p.nombre),
        }),
      })

      if (!res.ok) {
        const cuerpo = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(cuerpo?.error ?? 'No se pudo guardar el equipo')
      }

      setMensaje(`Equipo "${nombreEquipo.trim()}" guardado`)
      setNombreEquipo('')
      setElegidos([])
      await cargarEquipos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setGuardando(false)
    }
  }

  const eliminarEquipo = async (id: number) => {
    const res = await fetch(`${API_EQUIPOS}/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      setError('No se pudo eliminar el equipo')
      return
    }
    setEquipos((prev) => prev.filter((eq) => eq.id !== id))
  }

  return (
    <section>
      <h2>Crear equipo</h2>

      <label>
        Nombre del equipo
        <input value={nombreEquipo} onChange={(e) => setNombreEquipo(e.target.value)} />
      </label>

      <form onSubmit={agregarPokemon}>
        <SearchPanel
          eyebrow="Equipo"
          titulo="Agregar Pokémon"
          nivel="h2"
          value={busqueda}
          onChange={setBusqueda}
          placeholder="ej: pikachu"
          ariaLabel="Buscar Pokémon para el equipo"
        >
          <button type="submit" disabled={buscando || elegidos.length >= MAX_POKEMON}>
            {buscando ? 'Buscando...' : 'Agregar'}
          </button>
        </SearchPanel>
      </form>

      <ul>
        {elegidos.map((p) => (
          <li key={p.nombre}>
            {p.sprite && <img src={p.sprite} alt={p.nombre} width={56} />}
            {p.nombre}
            <button type="button" onClick={() => quitarPokemon(p.nombre)}>
              Quitar
            </button>
          </li>
        ))}
      </ul>
      <p>{elegidos.length}/{MAX_POKEMON}</p>

      <button type="button" onClick={guardarEquipo} disabled={guardando}>
        {guardando ? 'Guardando...' : 'Guardar equipo'}
      </button>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p>{mensaje}</p>}

      <h2>Mis equipos</h2>
      {equipos.length === 0 && <p>Todavía no creaste ningún equipo.</p>}

      {equipos.map((eq) => (
        <article key={eq.id}>
          <h3>{eq.nombre}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {eq.pokemones.map((p) => (
              <figure key={p.nombre}>
                {p.sprite && <img src={p.sprite} alt={p.nombre} width={56} />}
                <figcaption>
                  {p.nombre}
                  {p.tipo && ` (${p.tipo})`}
                </figcaption>
              </figure>
            ))}
          </div>
          <button type="button" onClick={() => eliminarEquipo(eq.id)}>
            Eliminar
          </button>
        </article>
      ))}
    </section>
  )
}
