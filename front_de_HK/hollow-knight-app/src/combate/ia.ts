// Decisiones de la CPU. No hace trampa: usa solo lo que se ve en el campo, como haría una persona.

import {
  activosVivos,
  banca,
  calcularDanio,
  enCampo,
  objetivosDe,
  puedeMegaevolucionar,
  rivalDe,
  totalBase,
  type Accion,
  type EstadoCombate,
  type Forma,
  type Lado,
  type Luchador,
  type PokemonCombate,
  type Reemplazo,
  type Rng,
} from './motor'
import { efectividad } from './efectividad'
import type { Movimiento } from './movimientos'

/** Cuánto ruido se suma a cada puntaje, para que la CPU no juegue siempre igual */
const RUIDO = 0.15

/** Qué parte de los PS que le quedan al defensor saca el ataque, en promedio y sin crítico (0 a 1). */
function fraccion(atacante: Luchador, defensor: Luchador, mov: Movimiento, spread: boolean): number {
  const danio = calcularDanio(atacante, defensor, mov, { spread, critico: false, aleatorio: 0.925 })
  return Math.min(1, danio / Math.max(1, defensor.hp)) * ((mov.precision ?? 100) / 100)
}

function mejorGolpe(atacante: Luchador, defensor: Luchador): number {
  return Math.max(0, ...atacante.movimientos.map((m) => fraccion(atacante, defensor, m, false)))
}

/** Lo más fuerte que le pueden pegar los rivales que están en el campo. */
function amenaza(s: EstadoCombate, l: Luchador): number {
  return Math.max(0, ...activosVivos(s, rivalDe(l.lado)).map((r) => mejorGolpe(r, l)))
}

function puntuar(s: EstadoCombate, actor: Luchador, mov: Movimiento, objetivo?: string): number {
  if (mov.proteccion) {
    if (actor.usoProteccion) return -1
    if (s.formato === 'individual') return 0.05
    return amenaza(s, actor) >= 0.5 ? 0.45 : 0.2
  }
  if (mov.categoria === 'estado') {
    const stats = Object.keys(mov.cambiosPropios ?? {}) as Array<keyof Luchador['cambios']>
    if (stats.some((st) => actor.cambios[st] >= 2)) return 0
    return actor.hp / actor.hpMax > 0.6 && amenaza(s, actor) < 0.45 ? 0.7 : 0.05
  }

  const objetivos = objetivosDe(s, actor, mov, objetivo)
  const spread = objetivos.length > 1
  let puntaje = 0
  for (const o of objetivos) {
    const f = fraccion(actor, o, mov, spread)
    // Pegarle al compañero (Terremoto en dobles) resta, y bastante
    if (o.lado === actor.lado) puntaje -= f * 1.5
    else puntaje += f + (f >= 1 ? 0.5 : 0)
  }
  return mov.retroceso ? puntaje - 0.05 : puntaje
}

/** La mega que mejor aprovecha los ataques del Pokémon (Charizard X si pega físico, Y si pega especial). */
function mejorMega(actor: Luchador): Forma {
  const fisico = actor.movimientos.some((m) => m.categoria === 'fisico')
  const valor = (f: Forma) => (fisico ? f.base.atk : f.base.spa) + f.base.spe / 2
  return actor.megas.reduce((mejor, m) => (valor(m) > valor(mejor) ? m : mejor))
}

/** Una acción por cada Pokémon del lado que está en el campo. Megaevoluciona apenas puede. */
export function elegirAcciones(s: EstadoCombate, lado: Lado, rng: Rng): Accion[] {
  const acciones: Accion[] = []
  let megaElegida = false
  for (const actor of activosVivos(s, lado)) {
    let mejor: Extract<Accion, { tipo: 'movimiento' }> | null = null
    let mejorPuntaje = -Infinity
    for (const [i, mov] of actor.movimientos.entries()) {
      const objetivos = mov.objetivo === 'uno' ? activosVivos(s, rivalDe(lado)).map((r) => r.uid) : [undefined]
      for (const objetivo of objetivos) {
        const puntaje = puntuar(s, actor, mov, objetivo) + rng() * RUIDO
        if (puntaje > mejorPuntaje) {
          mejorPuntaje = puntaje
          mejor = { tipo: 'movimiento', actor: actor.uid, movimiento: i, objetivo }
        }
      }
    }
    if (!mejor) continue
    if (!megaElegida && puedeMegaevolucionar(s, actor)) {
      mejor.mega = mejorMega(actor).nombre
      megaElegida = true
    }
    acciones.push(mejor)
  }
  return acciones
}

/** A quién mandar al campo cuando cae uno: el que mejor le pega a los rivales y menos sufre. */
export function elegirReemplazos(s: EstadoCombate, lado: Lado, posiciones: number[]): Reemplazo[] {
  const disponibles = banca(s, lado)
  const rivales = activosVivos(s, rivalDe(lado))
  const puntaje = (i: number) => {
    const l = s.lados[lado].equipo[i]
    const ofensa = Math.max(0, ...rivales.map((r) => mejorGolpe(l, r)))
    const defensa = Math.max(0, ...rivales.map((r) => mejorGolpe(r, l)))
    return ofensa - defensa * 0.7 + (l.hp / l.hpMax) * 0.2
  }
  const orden = [...disponibles].sort((a, b) => puntaje(b) - puntaje(a))
  const ocupadas = enCampo(s, lado)
  return posiciones
    .filter((p) => ocupadas[p] !== null)
    .slice(0, orden.length)
    .map((posicion, k) => ({ lado, posicion, entra: orden[k] }))
}

/** Los índices de los Pokémon que lleva la CPU, en orden (los primeros salen al campo). */
export function elegirSeleccion(
  equipo: PokemonCombate[],
  rivales: PokemonCombate[],
  cantidad: number,
  rng: Rng,
): number[] {
  const promedio = (valores: number[]) => (valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0)
  const puntaje = (p: PokemonCombate) => {
    const formas = [p.forma, ...p.megas]
    const fuerza = Math.max(...formas.map(totalBase)) / 100
    const tiposPropios = formas.flatMap((f) => f.tipos)
    const ofensa = promedio(rivales.map((r) => Math.max(...tiposPropios.map((t) => efectividad(t, r.forma.tipos)))))
    const defensa = promedio(rivales.map((r) => Math.max(...r.forma.tipos.map((t) => efectividad(t, p.forma.tipos)))))
    return fuerza + ofensa - defensa * 0.8 + rng() * 0.6
  }
  return equipo
    .map((p, i) => ({ i, puntaje: puntaje(p) }))
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, cantidad)
    .map((x) => x.i)
}
