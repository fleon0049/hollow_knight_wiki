// Nombre en español y colores de cada tipo, con la clave en inglés como la devuelve la PokeAPI.
// El color del texto es el que contrasta mejor con el fondo (al menos 4.5:1).

export type InfoTipo = { etiqueta: string; fondo: string; texto: string }

const OSCURO = '#0f172a'
const BLANCO = '#ffffff'

// En el orden oficial de la PokeAPI, que es el que usa el filtro
const TIPOS: Record<string, InfoTipo> = {
  normal: { etiqueta: 'Normal', fondo: '#a8a77a', texto: OSCURO },
  fighting: { etiqueta: 'Lucha', fondo: '#c22e28', texto: BLANCO },
  flying: { etiqueta: 'Volador', fondo: '#a98ff3', texto: OSCURO },
  poison: { etiqueta: 'Veneno', fondo: '#a33ea1', texto: BLANCO },
  ground: { etiqueta: 'Tierra', fondo: '#e2bf65', texto: OSCURO },
  rock: { etiqueta: 'Roca', fondo: '#b6a136', texto: OSCURO },
  bug: { etiqueta: 'Bicho', fondo: '#a6b91a', texto: OSCURO },
  ghost: { etiqueta: 'Fantasma', fondo: '#735797', texto: BLANCO },
  steel: { etiqueta: 'Acero', fondo: '#b7b7ce', texto: OSCURO },
  fire: { etiqueta: 'Fuego', fondo: '#ee8130', texto: OSCURO },
  water: { etiqueta: 'Agua', fondo: '#6390f0', texto: OSCURO },
  grass: { etiqueta: 'Planta', fondo: '#7ac74c', texto: OSCURO },
  electric: { etiqueta: 'Eléctrico', fondo: '#f7d02c', texto: OSCURO },
  psychic: { etiqueta: 'Psíquico', fondo: '#f95587', texto: OSCURO },
  ice: { etiqueta: 'Hielo', fondo: '#96d9d6', texto: OSCURO },
  dragon: { etiqueta: 'Dragón', fondo: '#6f35fc', texto: BLANCO },
  dark: { etiqueta: 'Siniestro', fondo: '#705746', texto: BLANCO },
  fairy: { etiqueta: 'Hada', fondo: '#d685ad', texto: OSCURO },
}

const ORDEN = Object.keys(TIPOS)

/** Si la PokeAPI suma un tipo que no está acá, se muestra con su nombre y el azul de siempre. */
export function infoTipo(tipo: string): InfoTipo {
  return TIPOS[tipo] ?? { etiqueta: tipo, fondo: '#1d4ed8', texto: '#eff6ff' }
}

/** Ordena tipos como la PokeAPI; los desconocidos van al final, por nombre. */
export function ordenarTipos(tipos: Iterable<string>): string[] {
  const posicion = (tipo: string) => {
    const i = ORDEN.indexOf(tipo)
    return i === -1 ? ORDEN.length : i
  }
  return [...tipos].sort((a, b) => posicion(a) - posicion(b) || a.localeCompare(b))
}
