// Tabla de tipos (de la 6.ª generación en adelante), con las claves en inglés como las da la PokeAPI.

type Relacion = { superEficaz: string[]; pocoEficaz: string[]; sinEfecto: string[] }

const r = (superEficaz: string[], pocoEficaz: string[], sinEfecto: string[] = []): Relacion => ({
  superEficaz,
  pocoEficaz,
  sinEfecto,
})

/** Tipo del ataque → contra qué tipos defensores pega x2, x0.5 o x0. */
const TABLA: Record<string, Relacion> = {
  normal: r([], ['rock', 'steel'], ['ghost']),
  fire: r(['grass', 'ice', 'bug', 'steel'], ['fire', 'water', 'rock', 'dragon']),
  water: r(['fire', 'ground', 'rock'], ['water', 'grass', 'dragon']),
  electric: r(['water', 'flying'], ['electric', 'grass', 'dragon'], ['ground']),
  grass: r(['water', 'ground', 'rock'], ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel']),
  ice: r(['grass', 'ground', 'flying', 'dragon'], ['fire', 'water', 'ice', 'steel']),
  fighting: r(['normal', 'ice', 'rock', 'dark', 'steel'], ['poison', 'flying', 'psychic', 'bug', 'fairy'], ['ghost']),
  poison: r(['grass', 'fairy'], ['poison', 'ground', 'rock', 'ghost'], ['steel']),
  ground: r(['fire', 'electric', 'poison', 'rock', 'steel'], ['grass', 'bug'], ['flying']),
  flying: r(['grass', 'fighting', 'bug'], ['electric', 'rock', 'steel']),
  psychic: r(['fighting', 'poison'], ['psychic', 'steel'], ['dark']),
  bug: r(['grass', 'psychic', 'dark'], ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy']),
  rock: r(['fire', 'ice', 'flying', 'bug'], ['fighting', 'ground', 'steel']),
  ghost: r(['psychic', 'ghost'], ['dark'], ['normal']),
  dragon: r(['dragon'], ['steel'], ['fairy']),
  dark: r(['psychic', 'ghost'], ['fighting', 'dark', 'fairy']),
  steel: r(['ice', 'rock', 'fairy'], ['fire', 'water', 'electric', 'steel']),
  fairy: r(['fighting', 'dragon', 'dark'], ['fire', 'poison', 'steel']),
}

/** Los 18 tipos, en el orden de la PokeAPI. */
export const TIPOS_DE_ATAQUE = Object.keys(TABLA)

/** Multiplicador de un ataque de tipo `ataque` contra un Pokémon de `defensor` (uno o dos tipos): 0, 0.25 ... 4. */
export function efectividad(ataque: string, defensor: string[]): number {
  const relacion = TABLA[ataque]
  if (!relacion) return 1
  return defensor.reduce((total, tipo) => {
    if (relacion.sinEfecto.includes(tipo)) return 0
    if (relacion.superEficaz.includes(tipo)) return total * 2
    if (relacion.pocoEficaz.includes(tipo)) return total * 0.5
    return total
  }, 1)
}
