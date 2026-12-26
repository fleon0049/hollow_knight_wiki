import { useCallback, useEffect, useState, type FormEvent } from 'react'
import SearchPanel from './SearchPanel'
import TipoPill from './TipoPill'
import EditorPokemon, { type Config } from './EditorPokemon'
import { apiFetch } from '../api/cliente'
import { nombreLegible } from '../pokemon/pokemon'

// El backend toma el entrenador del JWT, así que no hace falta mandarlo
const RUTA_EQUIPOS = '/api/equipos'
const MAX_POKEMON = 6

type PokemonEnEquipo = {
  nombre: string
  sprite: string | null
  tipo: string | null
  moves: string[]
  objeto: string | null
}
type Equipo = { id: number; nombre: string; entrenador: string; pokemones: PokemonEnEquipo[] }
type PokemonBuscado = { nombre: string; sprite: string | null }
type PokemonElegido = PokemonBuscado & Config
type Edicion = Config & { equipoId: number; posicion: number; nombre: string }

type PokeApiRespuesta = {
  name: string
  sprites: { front_default: string | null }
}

async function buscarPokemon(nombre: string): Promise<PokemonBuscado> {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(nombre)}`)
  if (!res.ok) throw new Error(`No encontramos "${nombre}" en la PokeAPI`)
  const data = (await res.json()) as PokeApiRespuesta
  return { nombre: data.name, sprite: data.sprites.front_default }
}

async function pedirEquipos(): Promise<Equipo[]> {
  const res = await apiFetch(RUTA_EQUIPOS)
  if (!res.ok) throw new Error('No se pudieron cargar tus equipos')
  return (await res.json()) as Equipo[]
}

export default function Team() {
  const [nombreEquipo, setNombreEquipo] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [elegidos, setElegidos] = useState<PokemonElegido[]>([])
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [buscando, setBuscando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [edicion, setEdicion] = useState<Edicion | null>(null)

  // Se usa después de guardar un equipo (no dentro de un efecto)
  const cargarEquipos = useCallback(async () => {
    try {
      setEquipos(await pedirEquipos())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }, [])

  // Carga inicial: el efecto solo sincroniza con la API.
  // Los setState ocurren cuando llega la respuesta, no de forma sincrónica.
  useEffect(() => {
    let ignorar = false

    const cargarInicial = async () => {
      try {
        const data = await pedirEquipos()
        if (!ignorar) setEquipos(data)
      } catch (err) {
        if (!ignorar) setError(err instanceof Error ? err.message : 'Error desconocido')
      }
    }

    cargarInicial()

    // Si el componente se desmonta antes de que llegue la respuesta, ignoramos el resultado viejo
    return () => {
      ignorar = true
    }
  }, [])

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
      setElegidos((prev) => [...prev, { ...pokemon, moves: [], objeto: null }])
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

  const configurarElegido = (nombre: string, config: Config) => {
    setElegidos((prev) => prev.map((p) => (p.nombre === nombre ? { ...p, ...config } : p)))
  }

  const guardarCambios = async () => {
    if (!edicion) return
    setError(null)
    setMensaje(null)
    try {
      const res = await apiFetch(`${RUTA_EQUIPOS}/${edicion.equipoId}/pokemones/${edicion.posicion}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moves: edicion.moves.filter(Boolean), objeto: edicion.objeto }),
      })
      if (!res.ok) throw new Error('No se pudieron guardar los cambios')
      setEdicion(null)
      await cargarEquipos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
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
      const res = await apiFetch(RUTA_EQUIPOS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreEquipo.trim(),
          pokemones: elegidos.map((p) => ({
            nombre: p.nombre,
            moves: p.moves.filter(Boolean),
            objeto: p.objeto,
          })),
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
    setError(null)
    setMensaje(null)
    try {
      const res = await apiFetch(`${RUTA_EQUIPOS}/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('No se pudo eliminar el equipo')
      setEquipos((prev) => prev.filter((eq) => eq.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  return (
    <section className="team-page">
      <div className="panel team-builder">
        <h2>Crear equipo</h2>

        <label className="field">
          Nombre del equipo
          <input
            value={nombreEquipo}
            onChange={(e) => setNombreEquipo(e.target.value)}
            maxLength={50}
            placeholder="ej: Equipo Kanto"
          />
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
            <button
              type="submit"
              className="btn-primary"
              disabled={buscando || elegidos.length >= MAX_POKEMON}
            >
              {buscando ? 'Buscando...' : 'Agregar'}
            </button>
          </SearchPanel>
        </form>

        <ul className="team-slots">
          {elegidos.map((p) => (
            <li key={p.nombre} className="team-slot">
              {p.sprite && <img src={p.sprite} alt={p.nombre} width={56} />}
              <span>{p.nombre}</span>
              <button type="button" className="btn-link" onClick={() => quitarPokemon(p.nombre)}>
                Quitar
              </button>
              <EditorPokemon
                nombre={p.nombre}
                value={p}
                onChange={(config) => configurarElegido(p.nombre, config)}
              />
            </li>
          ))}
        </ul>
        <p className="team-count">{elegidos.length}/{MAX_POKEMON}</p>

        <button type="button" className="btn-primary" onClick={guardarEquipo} disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar equipo'}
        </button>

        {error && <p role="alert" className="form-error">{error}</p>}
        {mensaje && <p className="form-ok">{mensaje}</p>}
      </div>

      <h2 className="team-list-title">Mis equipos</h2>
      {equipos.length === 0 && <p className="status">Todavía no creaste ningún equipo.</p>}

      <div className="team-list">
        {equipos.map((eq) => (
          <article key={eq.id} className="pokemon-card team-card">
            <h3>{eq.nombre}</h3>
            <div className="team-members">
              {eq.pokemones.map((p, posicion) => (
                <figure key={p.nombre}>
                  {p.sprite && <img src={p.sprite} alt={p.nombre} width={56} />}
                  <figcaption>
                    {p.nombre}
                    {p.tipo && <TipoPill tipo={p.tipo} />}
                  </figcaption>
                  {p.moves.length > 0 ? (
                    <ul className="member-moves">
                      {p.moves.map((m) => (
                        <li key={m}>{nombreLegible(m)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="member-vacio">Sin movimientos</p>
                  )}
                  <p className="member-objeto">
                    Objeto: <strong>{p.objeto ? nombreLegible(p.objeto) : 'ninguno'}</strong>
                  </p>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() =>
                      setEdicion({ equipoId: eq.id, posicion, nombre: p.nombre, moves: p.moves, objeto: p.objeto })
                    }
                  >
                    Editar
                  </button>
                </figure>
              ))}
            </div>
            {edicion?.equipoId === eq.id && (
              <div className="team-edicion">
                <EditorPokemon
                  nombre={edicion.nombre}
                  value={edicion}
                  onChange={(config) => setEdicion({ ...edicion, ...config })}
                />
                <div className="team-edicion-acciones">
                  <button type="button" className="btn-primary" onClick={guardarCambios}>
                    Guardar cambios
                  </button>
                  <button type="button" className="btn-link" onClick={() => setEdicion(null)}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
            <button type="button" className="btn-secondary" onClick={() => eliminarEquipo(eq.id)}>
              Eliminar
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
