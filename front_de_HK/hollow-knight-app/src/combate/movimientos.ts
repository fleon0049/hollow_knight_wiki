import { efectividad, TIPOS_DE_ATAQUE } from './efectividad'

export type Categoria = 'fisico' | 'especial' | 'estado'
/** uno: un rival (en dobles se elige cuál); rivales: los dos rivales; todos: rivales y compañero; propio: el que lo usa */
export type Objetivo = 'uno' | 'rivales' | 'todos' | 'propio'
export type StatCambiable = 'atk' | 'def' | 'spa' | 'spd' | 'spe'
export type EstadoAlterado = 'quemado' | 'paralizado' | 'envenenado'
export type Cambios = Partial<Record<StatCambiable, number>>

export type Movimiento = {
  nombre: string
  /** En inglés, como los tipos de la PokeAPI */
  tipo: string
  categoria: Categoria
  /** 0 en los de estado */
  poder: number
  /** En %; null si nunca falla */
  precision: number | null
  prioridad: number
  objetivo: Objetivo
  /** Golpe crítico con probabilidad 1/8 en vez de 1/24 */
  critAlto?: boolean
  /** Parte del daño causado que recibe el que ataca */
  retroceso?: number
  proteccion?: boolean
  /** En los de estado, lo que sube; en los de daño, lo que cambia después de pegar (A Bocajarro) */
  cambiosPropios?: Cambios
  secundario?: { probabilidad: number; estado?: EstadoAlterado; cambiosObjetivo?: Cambios }
}

type Ataque = Omit<Movimiento, 'tipo' | 'categoria' | 'prioridad' | 'objetivo'> & { objetivo?: Objetivo }

const ataque = (nombre: string, poder: number, precision: number | null, extra: Partial<Ataque> = {}): Ataque => ({
  nombre,
  poder,
  precision,
  ...extra,
})

/** Un ataque físico y uno especial por tipo. Los nombres son los oficiales en español. */
const ATAQUES: Record<string, { fisico: Ataque; especial: Ataque }> = {
  normal: {
    fisico: ataque('Golpe Cuerpo', 85, 100, { secundario: { probabilidad: 30, estado: 'paralizado' } }),
    especial: ataque('Vozarrón', 90, 100, { objetivo: 'rivales' }),
  },
  fire: {
    fisico: ataque('Puño Fuego', 75, 100, { secundario: { probabilidad: 10, estado: 'quemado' } }),
    especial: ataque('Lanzallamas', 90, 100, { secundario: { probabilidad: 10, estado: 'quemado' } }),
  },
  water: {
    fisico: ataque('Cascada', 80, 100),
    especial: ataque('Escaldar', 80, 100, { secundario: { probabilidad: 30, estado: 'quemado' } }),
  },
  grass: {
    fisico: ataque('Hoja Aguda', 90, 100, { critAlto: true }),
    especial: ataque('Energibola', 90, 100, { secundario: { probabilidad: 10, cambiosObjetivo: { spd: -1 } } }),
  },
  electric: {
    fisico: ataque('Puño Trueno', 75, 100, { secundario: { probabilidad: 10, estado: 'paralizado' } }),
    especial: ataque('Rayo', 90, 100, { secundario: { probabilidad: 10, estado: 'paralizado' } }),
  },
  ice: {
    fisico: ataque('Puño Hielo', 75, 100),
    especial: ataque('Rayo Hielo', 90, 100),
  },
  fighting: {
    fisico: ataque('A Bocajarro', 120, 100, { cambiosPropios: { def: -1, spd: -1 } }),
    especial: ataque('Esfera Aural', 80, null),
  },
  poison: {
    fisico: ataque('Puya Nociva', 80, 100, { secundario: { probabilidad: 30, estado: 'envenenado' } }),
    especial: ataque('Bomba Lodo', 90, 100, { secundario: { probabilidad: 30, estado: 'envenenado' } }),
  },
  ground: {
    fisico: ataque('Terremoto', 100, 100, { objetivo: 'todos' }),
    especial: ataque('Tierra Viva', 90, 100, { secundario: { probabilidad: 10, cambiosObjetivo: { spd: -1 } } }),
  },
  flying: {
    fisico: ataque('Pájaro Osado', 120, 100, { retroceso: 1 / 3 }),
    especial: ataque('Tajo Aéreo', 75, 95),
  },
  psychic: {
    fisico: ataque('Cabezazo Zen', 80, 90),
    especial: ataque('Psíquico', 90, 100, { secundario: { probabilidad: 10, cambiosObjetivo: { spd: -1 } } }),
  },
  bug: {
    fisico: ataque('Tijera X', 80, 100),
    especial: ataque('Zumbido', 90, 100, { secundario: { probabilidad: 10, cambiosObjetivo: { spd: -1 } } }),
  },
  rock: {
    fisico: ataque('Avalancha', 75, 90, { objetivo: 'rivales' }),
    especial: ataque('Joya de Luz', 80, 100),
  },
  ghost: {
    fisico: ataque('Garra Umbría', 70, 100, { critAlto: true }),
    especial: ataque('Bola Sombra', 80, 100, { secundario: { probabilidad: 20, cambiosObjetivo: { spd: -1 } } }),
  },
  dragon: {
    fisico: ataque('Garra Dragón', 80, 100),
    especial: ataque('Pulso Dragón', 85, 100),
  },
  dark: {
    fisico: ataque('Triturar', 80, 100, { secundario: { probabilidad: 20, cambiosObjetivo: { def: -1 } } }),
    especial: ataque('Pulso Umbrío', 80, 100),
  },
  steel: {
    fisico: ataque('Cabeza de Hierro', 80, 100),
    especial: ataque('Foco Resplandor', 80, 100, { secundario: { probabilidad: 10, cambiosObjetivo: { spd: -1 } } }),
  },
  fairy: {
    fisico: ataque('Carantoña', 90, 90, { secundario: { probabilidad: 10, cambiosObjetivo: { atk: -1 } } }),
    especial: ataque('Brillo Mágico', 80, 100, { objetivo: 'rivales' }),
  },
}

const PROTECCION: Movimiento = {
  nombre: 'Protección',
  tipo: 'normal',
  categoria: 'estado',
  poder: 0,
  precision: null,
  prioridad: 4,
  objetivo: 'propio',
  proteccion: true,
}

const DANZA_ESPADA: Movimiento = {
  nombre: 'Danza Espada',
  tipo: 'normal',
  categoria: 'estado',
  poder: 0,
  precision: null,
  prioridad: 0,
  objetivo: 'propio',
  cambiosPropios: { atk: 2 },
}

const MAQUINACION: Movimiento = {
  nombre: 'Maquinación',
  tipo: 'dark',
  categoria: 'estado',
  poder: 0,
  precision: null,
  prioridad: 0,
  objetivo: 'propio',
  cambiosPropios: { spa: 2 },
}

function movimientoDeTipo(tipo: string, categoria: 'fisico' | 'especial'): Movimiento {
  const { objetivo = 'uno', ...datos } = ATAQUES[tipo][categoria]
  return { ...datos, tipo, categoria, prioridad: 0, objetivo }
}

/** Elige de a uno los tipos que más tipos nuevos cubren con un súper eficaz. */
function tiposDeCobertura(propios: string[], cantidad: number): string[] {
  const elegidos = [...propios]
  const cobertura: string[] = []
  while (cobertura.length < cantidad) {
    let mejor: string | null = null
    let mejorPuntaje = -1
    for (const tipo of TIPOS_DE_ATAQUE) {
      if (elegidos.includes(tipo)) continue
      const puntaje = TIPOS_DE_ATAQUE.filter(
        (defensor) =>
          efectividad(tipo, [defensor]) > 1 && !elegidos.some((e) => efectividad(e, [defensor]) > 1),
      ).length
      if (puntaje > mejorPuntaje) {
        mejor = tipo
        mejorPuntaje = puntaje
      }
    }
    if (!mejor) break
    elegidos.push(mejor)
    cobertura.push(mejor)
  }
  return cobertura
}

/**
 * Los 4 movimientos de un Pokémon: hasta 3 ataques de sus tipos (contando los de su mega) y de cobertura,
 * todos de la categoría de su mejor stat de ataque, y uno de apoyo: Protección en dobles,
 * Danza Espada o Maquinación en individuales.
 */
export function armarMovimientos(
  tipos: string[],
  categoria: 'fisico' | 'especial',
  dobles: boolean,
): Movimiento[] {
  const propios = [...new Set(tipos)].filter((t) => t in ATAQUES).slice(0, 3)
  const deAtaque = [...propios, ...tiposDeCobertura(propios, 3 - propios.length)]
  const apoyo = dobles ? PROTECCION : categoria === 'fisico' ? DANZA_ESPADA : MAQUINACION
  return [...deAtaque.map((tipo) => movimientoDeTipo(tipo, categoria)), apoyo]
}
