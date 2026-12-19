// Lo que los combates piden al backend: los equipos guardados, el detalle de cada Pokémon y sus megas.

import { apiFetch } from '../api/cliente'
import type { PokemonDetalle, PokemonResumen } from '../pokemon/pokemon'
import { TAMANIO_EQUIPO, type Forma, type PokemonCombate, type Rng, type Stats } from './motor'

/** Lo que devuelve GET /api/equipos (misma forma que en Team.tsx). */
export type EquipoGuardado = {
  id: number
  nombre: string
  pokemones: Array<{ nombre: string; sprite: string | null; tipo: string | null }>
}

/** Lo que devuelve GET /api/megas. */
type MegaEvolucion = { pokemon: string; formas: string[] }

async function pedirJson<T>(ruta: string, errorPorDefecto: string): Promise<T> {
  const res = await apiFetch(ruta).catch(() => null)
  if (!res) throw new Error('No se pudo conectar con el servidor.')
  if (!res.ok) {
    const cuerpo = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(cuerpo?.error ?? errorPorDefecto)
  }
  return (await res.json()) as T
}

export const pedirEquipos = () => pedirJson<EquipoGuardado[]>('/api/equipos', 'No se pudieron cargar tus equipos.')

// La lista de megas y el catálogo no cambian: se piden una vez. Si fallan, se vuelve a intentar la próxima.
let megas: Promise<Map<string, string[]>> | null = null
let catalogo: Promise<PokemonResumen[]> | null = null

function pedirMegas(): Promise<Map<string, string[]>> {
  megas ??= pedirJson<MegaEvolucion[]>('/api/megas', 'No se pudo cargar la lista de megaevoluciones.')
    .then((lista) => new Map(lista.map((m) => [m.pokemon, m.formas])))
    .catch((err: unknown) => {
      megas = null
      throw err
    })
  return megas
}

function pedirCatalogo(): Promise<PokemonResumen[]> {
  catalogo ??= pedirJson<PokemonResumen[]>('/api/pokemon', 'No se pudo cargar la Pokédex.').catch((err: unknown) => {
    catalogo = null
    throw err
  })
  return catalogo
}

const pedirDetalle = (nombre: string) =>
  pedirJson<PokemonDetalle>(`/api/pokemon/${encodeURIComponent(nombre)}`, `No se pudo cargar a ${nombre}.`)

/** "charizard-mega-x" → "Mega Charizard X"; "mr-mime" → "Mr Mime" */
export function nombreVisible(nombre: string): string {
  const mega = /^(.*)-mega(?:-([xyz]))?$/.exec(nombre)
  if (mega) return `Mega ${nombreVisible(mega[1])}${mega[2] ? ` ${mega[2].toUpperCase()}` : ''}`
  return nombre
    .split('-')
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(' ')
}

const STATS_POKEAPI: Record<string, keyof Stats> = {
  hp: 'hp',
  attack: 'atk',
  defense: 'def',
  'special-attack': 'spa',
  'special-defense': 'spd',
  speed: 'spe',
}

function aForma(d: PokemonDetalle): Forma {
  const base: Stats = { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }
  for (const stat of d.stats) {
    const clave = STATS_POKEAPI[stat.name]
    if (clave) base[clave] = stat.base
  }
  return {
    nombre: d.name,
    etiqueta: nombreVisible(d.name),
    tipos: d.types.length ? d.types : ['normal'],
    base,
    sprites: {
      frente: d.sprite,
      espalda: d.spriteBack ?? null,
      frenteAnimado: d.spriteAnimado ?? null,
      espaldaAnimado: d.spriteAnimadoBack ?? null,
      artwork: d.artwork,
    },
  }
}

async function cargarPokemon(nombre: string): Promise<PokemonCombate> {
  const [detalle, mapa] = await Promise.all([pedirDetalle(nombre), pedirMegas()])
  const formas = await Promise.all((mapa.get(detalle.name) ?? []).map(pedirDetalle))
  return { forma: aForma(detalle), megas: formas.map(aForma) }
}

export function cargarEquipo(nombres: string[]): Promise<PokemonCombate[]> {
  return Promise.all(nombres.map(cargarPokemon))
}

/** Seis especies distintas al azar; dos de ellas pueden megaevolucionar, para que la CPU tenga con qué. */
export async function equipoAlAzar(rng: Rng): Promise<string[]> {
  const [especies, mapa] = await Promise.all([pedirCatalogo(), pedirMegas()])
  const elegir = (lista: PokemonResumen[], cantidad: number, ya: string[]) => {
    const disponibles = lista.filter((p) => !ya.includes(p.name))
    const elegidos: string[] = []
    while (elegidos.length < cantidad && disponibles.length > 0) {
      elegidos.push(disponibles.splice(Math.floor(rng() * disponibles.length), 1)[0].name)
    }
    return elegidos
  }
  const conMega = elegir(
    especies.filter((p) => mapa.has(p.name)),
    2,
    [],
  )
  return [...conMega, ...elegir(especies, TAMANIO_EQUIPO - conMega.length, conMega)]
}
