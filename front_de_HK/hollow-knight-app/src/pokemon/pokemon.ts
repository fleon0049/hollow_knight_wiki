/** Lo que devuelve GET /api/pokemon: todas las especies, ordenadas por número de Pokédex. */
export type PokemonResumen = {
  id: number
  name: string
  sprite: string
  /** El tipo principal primero */
  types: string[]
}

/** Lo que devuelve GET /api/pokemon/{id}. */
export type PokemonDetalle = {
  id: number
  name: string
  sprite: string | null
  /** Ilustración oficial, más grande que el sprite */
  artwork: string | null
  /** De espaldas, para el lado propio en los combates */
  spriteBack: string | null
  /** GIFs animados; null en las formas que todavía no los tienen */
  spriteAnimado: string | null
  spriteAnimadoBack: string | null
  types: string[]
  heightM: number
  weightKg: number
  /** En el orden de la PokeAPI: hp, attack, defense, special-attack, special-defense, speed */
  stats: Array<{ name: string; base: number }>
}

/** El stat base más alto que existe (los PS de Blissey); sirve de tope para las barras. */
export const STAT_MAXIMO = 255

const ETIQUETAS_STATS: Record<string, string> = {
  hp: 'PS',
  attack: 'Ataque',
  defense: 'Defensa',
  'special-attack': 'Ataque esp.',
  'special-defense': 'Defensa esp.',
  speed: 'Velocidad',
}

export function etiquetaStat(nombre: string): string {
  return ETIQUETAS_STATS[nombre] ?? nombre
}

/** 25 → "#0025" */
export function numeroPokedex(id: number): string {
  return `#${String(id).padStart(4, '0')}`
}

/** "alluring-voice" → "alluring voice"; la mayúscula inicial la pone el CSS */
export function nombreLegible(nombre: string): string {
  return nombre.replaceAll('-', ' ')
}
