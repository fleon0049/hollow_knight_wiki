// Motor de combate: funciones puras que reciben un estado y devuelven uno nuevo, más los "frames"
// (cada mensaje con el estado tal como quedó en ese momento) que la interfaz va mostrando de a uno.
// Sigue las reglas de los combates oficiales simplificadas: nivel 50, una megaevolución por combate,
// los cambios antes que los movimientos y, entre los movimientos, primero la prioridad y después la velocidad.

import { efectividad } from './efectividad'
import {
  armarMovimientos,
  type Cambios,
  type EstadoAlterado,
  type Movimiento,
  type StatCambiable,
} from './movimientos'

export type Formato = 'individual' | 'dobles'
export type Lado = 'jugador' | 'rival'
/** Devuelve un número en [0, 1), como Math.random */
export type Rng = () => number

/** Individual: se eligen 3 de 6 y pelea 1 a la vez. Dobles: se eligen 4 de 6 y pelean 2 a la vez. */
export const REGLAS: Record<Formato, { elegir: number; activos: number }> = {
  individual: { elegir: 3, activos: 1 },
  dobles: { elegir: 4, activos: 2 },
}
export const TAMANIO_EQUIPO = 6
export const NIVEL = 50

export type Stats = { hp: number; atk: number; def: number; spa: number; spd: number; spe: number }

export type Sprites = {
  frente: string | null
  espalda: string | null
  frenteAnimado: string | null
  espaldaAnimado: string | null
  artwork: string | null
}

export type Forma = {
  /** Nombre de la PokeAPI ("charizard-mega-x") */
  nombre: string
  /** Nombre para mostrar ("Mega Charizard X") */
  etiqueta: string
  tipos: string[]
  base: Stats
  sprites: Sprites
}

/** Un Pokémon listo para combatir: su forma normal y las megas a las que puede llegar. */
export type PokemonCombate = { forma: Forma; megas: Forma[] }

export type Luchador = {
  /** "jugador-0", "rival-3": lado e índice en el equipo elegido */
  uid: string
  lado: Lado
  forma: Forma
  megas: Forma[]
  esMega: boolean
  stats: Stats
  hpMax: number
  hp: number
  movimientos: Movimiento[]
  cambios: Record<StatCambiable, number>
  estado: EstadoAlterado | null
  /** Usó Protección este turno */
  protegido: boolean
  /** Usó Protección el turno anterior: si la repite, falla */
  usoProteccion: boolean
  /** Ya se anunció que se debilitó */
  debilitado: boolean
}

export type LadoCombate = {
  /** Los Pokémon elegidos en la vista previa, en ese orden */
  equipo: Luchador[]
  /** Índice en `equipo` del Pokémon en cada posición del campo; null si ya no quedan para cubrirla */
  activos: Array<number | null>
  megaUsada: boolean
}

export type EstadoCombate = {
  formato: Formato
  turno: number
  lados: Record<Lado, LadoCombate>
  ganador: Lado | 'empate' | null
}

export type Accion =
  | { tipo: 'movimiento'; actor: string; movimiento: number; objetivo?: string; mega?: string }
  | { tipo: 'cambio'; actor: string; entra: number }

export type Reemplazo = { lado: Lado; posicion: number; entra: number }

export type Efecto = {
  tipo: 'ataque' | 'golpe' | 'mega' | 'debilitado' | 'entrada' | 'proteccion' | 'estado' | 'sube' | 'baja'
  uid: string
}

export type Frame = { texto: string; estado: EstadoCombate; efectos: Efecto[] }
export type Resultado = { estado: EstadoCombate; frames: Frame[] }

// ---------- Azar ----------

/** Generador con semilla (mulberry32): con la misma semilla da los mismos números, útil para probar el motor. */
export function crearRng(semilla: number): Rng {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- Stats ----------

const IV = 31
/** 84 puntos de esfuerzo en cada stat: el reparto parejo de los 510 que hay */
const EV = 84

export function calcularStats(base: Stats): Stats {
  const parte = (b: number) => Math.floor(((2 * b + IV + Math.floor(EV / 4)) * NIVEL) / 100)
  return {
    // Shedinja tiene siempre 1 PS
    hp: base.hp === 1 ? 1 : parte(base.hp) + NIVEL + 10,
    atk: parte(base.atk) + 5,
    def: parte(base.def) + 5,
    spa: parte(base.spa) + 5,
    spd: parte(base.spd) + 5,
    spe: parte(base.spe) + 5,
  }
}

const multiplicador = (etapa: number) => (etapa >= 0 ? (2 + etapa) / 2 : 2 / (2 - etapa))

export function velocidad(l: Luchador): number {
  return Math.floor(l.stats.spe * multiplicador(l.cambios.spe) * (l.estado === 'paralizado' ? 0.5 : 1))
}

export function totalBase(forma: Forma): number {
  const b = forma.base
  return b.hp + b.atk + b.def + b.spa + b.spd + b.spe
}

const sinCambios = (): Record<StatCambiable, number> => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0 })

function crearLuchador(p: PokemonCombate, lado: Lado, indice: number, formato: Formato): Luchador {
  const stats = calcularStats(p.forma.base)
  // Con una sola mega, los movimientos se piensan para ella (que es lo que se va a usar);
  // con varias (Charizard X e Y), para la forma normal.
  const referencia = p.megas.length === 1 ? p.megas[0] : p.forma
  const categoria = referencia.base.atk >= referencia.base.spa ? 'fisico' : 'especial'
  const tipos = [...p.forma.tipos, ...p.megas.flatMap((m) => m.tipos)]
  return {
    uid: `${lado}-${indice}`,
    lado,
    forma: p.forma,
    megas: p.megas,
    esMega: false,
    stats,
    hpMax: stats.hp,
    hp: stats.hp,
    movimientos: armarMovimientos(tipos, categoria, formato === 'dobles'),
    cambios: sinCambios(),
    estado: null,
    protegido: false,
    usoProteccion: false,
    debilitado: false,
  }
}

// ---------- Consultas ----------

export const rivalDe = (lado: Lado): Lado => (lado === 'jugador' ? 'rival' : 'jugador')

export function todos(s: EstadoCombate): Luchador[] {
  return [...s.lados.jugador.equipo, ...s.lados.rival.equipo]
}

export function buscar(s: EstadoCombate, uid: string): Luchador | undefined {
  return todos(s).find((l) => l.uid === uid)
}

/** El Pokémon en cada posición del campo (null si está vacía), debilitado o no. */
export function enCampo(s: EstadoCombate, lado: Lado): Array<Luchador | null> {
  const l = s.lados[lado]
  return l.activos.map((i) => (i === null ? null : l.equipo[i]))
}

export function activosVivos(s: EstadoCombate, lado: Lado): Luchador[] {
  return enCampo(s, lado).filter((l): l is Luchador => l !== null && l.hp > 0)
}

function esActivo(s: EstadoCombate, l: Luchador): boolean {
  return enCampo(s, l.lado).some((a) => a?.uid === l.uid)
}

export function indiceEnEquipo(s: EstadoCombate, l: Luchador): number {
  return s.lados[l.lado].equipo.findIndex((e) => e.uid === l.uid)
}

/** Los que pueden entrar al campo: no están debilitados ni ya en el campo. */
export function banca(s: EstadoCombate, lado: Lado): number[] {
  const l = s.lados[lado]
  return l.equipo.flatMap((p, i) => (p.hp > 0 && !l.activos.includes(i) ? [i] : []))
}

export function puedeMegaevolucionar(s: EstadoCombate, l: Luchador): boolean {
  return !s.lados[l.lado].megaUsada && !l.esMega && l.megas.length > 0
}

/** A quién le pega un movimiento. Si el elegido ya cayó, el ataque va al otro rival, como en los juegos. */
export function objetivosDe(s: EstadoCombate, actor: Luchador, mov: Movimiento, objetivo?: string): Luchador[] {
  const rivales = activosVivos(s, rivalDe(actor.lado))
  switch (mov.objetivo) {
    case 'propio':
      return [actor]
    case 'uno': {
      const elegido = rivales.find((r) => r.uid === objetivo) ?? rivales[0]
      return elegido ? [elegido] : []
    }
    case 'rivales':
      return rivales
    case 'todos':
      return [...rivales, ...activosVivos(s, actor.lado).filter((l) => l.uid !== actor.uid)]
  }
}

/** Las posiciones del campo con un Pokémon debilitado que hay que reemplazar antes del próximo turno. */
export function reemplazosPendientes(s: EstadoCombate, lado: Lado): number[] {
  if (s.ganador) return []
  return enCampo(s, lado).flatMap((l, posicion) => (l !== null && l.hp <= 0 ? [posicion] : []))
}

// ---------- Daño ----------

export type OpcionesDanio = { spread: boolean; critico: boolean; aleatorio: number }

/** La fórmula de daño de los juegos (5.ª generación en adelante). 0 si el defensor es inmune. */
export function calcularDanio(
  atacante: Luchador,
  defensor: Luchador,
  mov: Movimiento,
  { spread, critico, aleatorio }: OpcionesDanio,
): number {
  if (mov.categoria === 'estado') return 0
  const ef = efectividad(mov.tipo, defensor.forma.tipos)
  if (ef === 0) return 0

  const fisico = mov.categoria === 'fisico'
  const statA = fisico ? 'atk' : 'spa'
  const statD = fisico ? 'def' : 'spd'
  let etapaA = atacante.cambios[statA]
  let etapaD = defensor.cambios[statD]
  // El crítico ignora las bajadas del que ataca y las subidas del que defiende
  if (critico) {
    etapaA = Math.max(0, etapaA)
    etapaD = Math.min(0, etapaD)
  }
  const a = Math.floor(atacante.stats[statA] * multiplicador(etapaA))
  const d = Math.max(1, Math.floor(defensor.stats[statD] * multiplicador(etapaD)))

  let danio = Math.floor(Math.floor((Math.floor((2 * NIVEL) / 5 + 2) * mov.poder * a) / d) / 50) + 2
  if (spread) danio = Math.floor(danio * 0.75)
  if (critico) danio = Math.floor(danio * 1.5)
  danio = Math.floor(danio * aleatorio)
  if (atacante.forma.tipos.includes(mov.tipo)) danio = Math.floor(danio * 1.5)
  danio = Math.floor(danio * ef)
  if (fisico && atacante.estado === 'quemado') danio = Math.floor(danio * 0.5)
  return Math.max(1, danio)
}

// ---------- Textos ----------

const sujeto = (l: Luchador) => (l.lado === 'rival' ? `El ${l.forma.etiqueta} rival` : l.forma.etiqueta)
const aObjeto = (l: Luchador) => (l.lado === 'rival' ? `al ${l.forma.etiqueta} rival` : `a ${l.forma.etiqueta}`)
const deObjeto = (l: Luchador) => (l.lado === 'rival' ? `del ${l.forma.etiqueta} rival` : `de ${l.forma.etiqueta}`)
const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

const NOMBRES_STATS: Record<StatCambiable, string> = {
  atk: 'el Ataque',
  def: 'la Defensa',
  spa: 'el Ataque Especial',
  spd: 'la Defensa Especial',
  spe: 'la Velocidad',
}

const INMUNES: Record<EstadoAlterado, string[]> = {
  quemado: ['fire'],
  paralizado: ['electric'],
  envenenado: ['poison', 'steel'],
}

const TEXTO_ESTADO: Record<EstadoAlterado, string> = {
  quemado: 'se quemó',
  paralizado: 'quedó paralizado',
  envenenado: 'fue envenenado',
}

/** "A", "A y B" */
const unir = (nombres: string[]) =>
  nombres.length <= 1 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`

// ---------- Turno ----------

type Emitir = (texto: string, efectos?: Efecto[]) => void

function escena(s: EstadoCombate): { frames: Frame[]; emitir: Emitir } {
  const frames: Frame[] = []
  const emitir: Emitir = (texto, efectos = []) => frames.push({ texto, estado: structuredClone(s), efectos })
  return { frames, emitir }
}

export function crearCombate(formato: Formato, equipos: Record<Lado, PokemonCombate[]>): Resultado {
  const lado = (l: Lado): LadoCombate => ({
    equipo: equipos[l].map((p, i) => crearLuchador(p, l, i, formato)),
    activos: [],
    megaUsada: false,
  })
  const s: EstadoCombate = { formato, turno: 1, lados: { jugador: lado('jugador'), rival: lado('rival') }, ganador: null }
  const { frames, emitir } = escena(s)

  emitir('¡Comienza el combate!')
  for (const l of ['rival', 'jugador'] as const) {
    const cantidad = Math.min(REGLAS[formato].activos, s.lados[l].equipo.length)
    s.lados[l].activos = Array.from({ length: cantidad }, (_, i) => i)
    const salen = enCampo(s, l).filter((p): p is Luchador => p !== null)
    const nombres = unir(salen.map((p) => p.forma.etiqueta))
    emitir(
      l === 'rival' ? `¡El rival envió a ${nombres}!` : `¡Adelante, ${nombres}!`,
      salen.map((p) => ({ tipo: 'entrada', uid: p.uid })),
    )
  }
  return { estado: s, frames }
}

function aplicarCambios(l: Luchador, cambios: Cambios, emitir: Emitir) {
  for (const [stat, delta] of Object.entries(cambios) as Array<[StatCambiable, number]>) {
    const antes = l.cambios[stat]
    const despues = Math.max(-6, Math.min(6, antes + delta))
    l.cambios[stat] = despues
    const real = despues - antes
    const cual = mayuscula(`${NOMBRES_STATS[stat]} ${deObjeto(l)}`)
    if (real === 0) {
      emitir(`¡${cual} no puede ${delta > 0 ? 'subir' : 'bajar'} más!`)
    } else {
      emitir(`¡${cual} ${real > 0 ? 'subió' : 'bajó'}${Math.abs(real) >= 2 ? ' mucho' : ''}!`, [
        { tipo: real > 0 ? 'sube' : 'baja', uid: l.uid },
      ])
    }
  }
}

function anunciarDebilitados(s: EstadoCombate, emitir: Emitir) {
  for (const l of todos(s)) {
    if (l.hp > 0 || l.debilitado) continue
    l.debilitado = true
    l.estado = null
    emitir(`¡${sujeto(l)} se debilitó!`, [{ tipo: 'debilitado', uid: l.uid }])
  }
}

function comprobarGanador(s: EstadoCombate) {
  const quedan = (lado: Lado) => s.lados[lado].equipo.some((l) => l.hp > 0)
  const jugador = quedan('jugador')
  const rival = quedan('rival')
  if (!jugador && !rival) s.ganador = 'empate'
  else if (!jugador) s.ganador = 'rival'
  else if (!rival) s.ganador = 'jugador'
}

function cambiar(s: EstadoCombate, actor: Luchador, entra: number, emitir: Emitir) {
  const lado = s.lados[actor.lado]
  const posicion = lado.activos.indexOf(indiceEnEquipo(s, actor))
  const nuevo = lado.equipo[entra]
  if (posicion === -1 || !nuevo || nuevo.hp <= 0 || lado.activos.includes(entra)) return

  // Las subidas y bajadas de stats se pierden al salir; la megaevolución y los estados, no
  actor.cambios = sinCambios()
  actor.usoProteccion = false
  lado.activos[posicion] = entra
  emitir(
    actor.lado === 'jugador'
      ? `¡${actor.forma.etiqueta}, vuelve! ¡Adelante, ${nuevo.forma.etiqueta}!`
      : `El rival retiró a ${actor.forma.etiqueta} y envió a ${nuevo.forma.etiqueta}.`,
    [{ tipo: 'entrada', uid: nuevo.uid }],
  )
}

function megaevolucionar(s: EstadoCombate, l: Luchador, nombreForma: string, emitir: Emitir) {
  const forma = l.megas.find((m) => m.nombre === nombreForma)
  if (!forma || !puedeMegaevolucionar(s, l)) return
  const antes = sujeto(l)
  l.forma = forma
  l.esMega = true
  // Los PS no cambian al megaevolucionar; el resto de los stats, sí
  l.stats = { ...calcularStats(forma.base), hp: l.stats.hp }
  s.lados[l.lado].megaUsada = true
  emitir(`¡${antes} megaevolucionó en ${forma.etiqueta}!`, [{ tipo: 'mega', uid: l.uid }])
}

function efectoSecundario(objetivo: Luchador, secundario: NonNullable<Movimiento['secundario']>, emitir: Emitir) {
  const { estado, cambiosObjetivo } = secundario
  if (estado && !objetivo.estado && !objetivo.forma.tipos.some((t) => INMUNES[estado].includes(t))) {
    objetivo.estado = estado
    emitir(`¡${sujeto(objetivo)} ${TEXTO_ESTADO[estado]}!`, [{ tipo: 'estado', uid: objetivo.uid }])
  }
  if (cambiosObjetivo) aplicarCambios(objetivo, cambiosObjetivo, emitir)
}

function usarMovimiento(
  s: EstadoCombate,
  actor: Luchador,
  accion: Extract<Accion, { tipo: 'movimiento' }>,
  rng: Rng,
  emitir: Emitir,
  usaronProteccion: Set<string>,
) {
  const mov = actor.movimientos[accion.movimiento]
  if (!mov || actor.hp <= 0 || !esActivo(s, actor)) return

  if (actor.estado === 'paralizado' && rng() < 0.25) {
    emitir(`¡${sujeto(actor)} está paralizado! No se puede mover.`, [{ tipo: 'estado', uid: actor.uid }])
    return
  }
  emitir(`¡${sujeto(actor)} usó ${mov.nombre}!`, [{ tipo: 'ataque', uid: actor.uid }])

  if (mov.proteccion) {
    if (actor.usoProteccion) {
      emitir('¡Pero falló!')
      return
    }
    actor.protegido = true
    usaronProteccion.add(actor.uid)
    emitir(`¡${sujeto(actor)} se está protegiendo!`, [{ tipo: 'proteccion', uid: actor.uid }])
    return
  }
  if (mov.categoria === 'estado') {
    if (mov.cambiosPropios) aplicarCambios(actor, mov.cambiosPropios, emitir)
    return
  }

  const objetivos = objetivosDe(s, actor, mov, accion.objetivo)
  if (objetivos.length === 0) {
    emitir('¡Pero no había ningún objetivo!')
    return
  }
  const spread = objetivos.length > 1
  let causado = 0

  for (const objetivo of objetivos) {
    if (objetivo.hp <= 0) continue
    if (objetivo.protegido) {
      emitir(`¡${sujeto(objetivo)} se protegió!`, [{ tipo: 'proteccion', uid: objetivo.uid }])
      continue
    }
    if (mov.precision !== null && rng() * 100 >= mov.precision) {
      emitir(`¡${sujeto(objetivo)} esquivó el ataque!`)
      continue
    }
    const ef = efectividad(mov.tipo, objetivo.forma.tipos)
    if (ef === 0) {
      emitir(`No afecta ${aObjeto(objetivo)}...`)
      continue
    }

    const critico = rng() < (mov.critAlto ? 1 / 8 : 1 / 24)
    const aleatorio = (85 + Math.floor(rng() * 16)) / 100
    const danio = Math.min(objetivo.hp, calcularDanio(actor, objetivo, mov, { spread, critico, aleatorio }))
    objetivo.hp -= danio
    causado += danio

    const notas = [
      critico ? '¡Un golpe crítico!' : '',
      ef > 1 ? '¡Es muy eficaz!' : '',
      ef < 1 ? 'No es muy eficaz...' : '',
    ].filter(Boolean)
    const porcentaje = Math.max(1, Math.round((danio / objetivo.hpMax) * 100))
    emitir([...notas, `${sujeto(objetivo)} perdió el ${porcentaje} % de sus PS.`].join(' '), [
      { tipo: 'golpe', uid: objetivo.uid },
    ])

    if (objetivo.hp > 0 && mov.secundario && rng() * 100 < mov.secundario.probabilidad) {
      efectoSecundario(objetivo, mov.secundario, emitir)
    }
    anunciarDebilitados(s, emitir)
  }

  if (causado > 0 && mov.retroceso && actor.hp > 0) {
    actor.hp = Math.max(0, actor.hp - Math.max(1, Math.floor(causado * mov.retroceso)))
    emitir(`${sujeto(actor)} también se hizo daño.`, [{ tipo: 'golpe', uid: actor.uid }])
  }
  if (causado > 0 && mov.cambiosPropios && actor.hp > 0) aplicarCambios(actor, mov.cambiosPropios, emitir)
  anunciarDebilitados(s, emitir)
  comprobarGanador(s)
}

function finDelTurno(s: EstadoCombate, emitir: Emitir) {
  const enCancha = [...activosVivos(s, 'jugador'), ...activosVivos(s, 'rival')]
  enCancha.sort((a, b) => velocidad(b) - velocidad(a))
  for (const l of enCancha) {
    if (l.estado !== 'quemado' && l.estado !== 'envenenado') continue
    l.hp = Math.max(0, l.hp - Math.max(1, Math.floor(l.hpMax / (l.estado === 'quemado' ? 16 : 8))))
    emitir(
      l.estado === 'quemado'
        ? `${sujeto(l)} se resiente de las quemaduras.`
        : `El veneno le resta PS ${aObjeto(l)}.`,
      [{ tipo: 'golpe', uid: l.uid }],
    )
    anunciarDebilitados(s, emitir)
  }
  comprobarGanador(s)
}

/** Deja un debilitado en el campo solo si queda alguien en la banca para reemplazarlo; si no, la posición queda vacía. */
function vaciarPosicionesSinReemplazo(s: EstadoCombate) {
  for (const lado of ['jugador', 'rival'] as const) {
    const l = s.lados[lado]
    let disponibles = banca(s, lado).length
    l.activos = l.activos.map((i) => {
      if (i === null || l.equipo[i].hp > 0) return i
      if (disponibles > 0) {
        disponibles -= 1
        return i
      }
      return null
    })
  }
}

/** Resuelve un turno con las acciones de los dos lados (una por cada Pokémon en el campo). */
export function resolverTurno(previo: EstadoCombate, acciones: Accion[], rng: Rng): Resultado {
  const s = structuredClone(previo)
  const { frames, emitir } = escena(s)
  if (s.ganador) return { estado: s, frames }

  // Una acción por Pokémon en el campo; se ignora lo que no corresponda
  const vistos = new Set<string>()
  const validas = acciones.flatMap((accion) => {
    const actor = buscar(s, accion.actor)
    if (!actor || actor.hp <= 0 || !esActivo(s, actor) || vistos.has(actor.uid)) return []
    vistos.add(actor.uid)
    return [{ accion, actor }]
  })
  const masRapidoPrimero = (a: { actor: Luchador }, b: { actor: Luchador }) => velocidad(b.actor) - velocidad(a.actor)
  const usaronProteccion = new Set<string>()

  // 1. Los cambios de Pokémon van antes que todo
  for (const { accion, actor } of validas.filter((v) => v.accion.tipo === 'cambio').sort(masRapidoPrimero)) {
    if (accion.tipo === 'cambio') cambiar(s, actor, accion.entra, emitir)
  }

  // 2. Después las megaevoluciones (cada lado puede una sola vez en todo el combate)
  for (const { accion, actor } of validas.filter((v) => v.accion.tipo === 'movimiento').sort(masRapidoPrimero)) {
    if (accion.tipo === 'movimiento' && accion.mega) megaevolucionar(s, actor, accion.mega, emitir)
  }

  // 3. Los movimientos, por prioridad y después por velocidad (ya con los stats de la mega)
  const ataques = validas.flatMap(({ accion, actor }) =>
    accion.tipo === 'movimiento'
      ? [{ accion, actor, prioridad: actor.movimientos[accion.movimiento]?.prioridad ?? 0, desempate: rng() }]
      : [],
  )
  ataques.sort(
    (a, b) =>
      b.prioridad - a.prioridad || velocidad(b.actor) - velocidad(a.actor) || a.desempate - b.desempate,
  )
  for (const { accion, actor } of ataques) {
    if (s.ganador) break
    usarMovimiento(s, actor, accion, rng, emitir, usaronProteccion)
  }

  // 4. Quemaduras y veneno
  if (!s.ganador) finDelTurno(s, emitir)

  for (const l of todos(s)) {
    l.protegido = false
    l.usoProteccion = usaronProteccion.has(l.uid)
  }
  vaciarPosicionesSinReemplazo(s)
  s.turno += 1
  return { estado: s, frames }
}

/** Manda a los reemplazos de los debilitados al campo. */
export function aplicarReemplazos(previo: EstadoCombate, reemplazos: Reemplazo[]): Resultado {
  const s = structuredClone(previo)
  const { frames, emitir } = escena(s)
  for (const { lado, posicion, entra } of reemplazos) {
    const l = s.lados[lado]
    const actual = l.activos[posicion]
    const nuevo = l.equipo[entra]
    if (actual === null || actual === undefined || l.equipo[actual].hp > 0) continue
    if (!nuevo || nuevo.hp <= 0 || l.activos.includes(entra)) continue
    l.activos[posicion] = entra
    emitir(
      lado === 'jugador' ? `¡Adelante, ${nuevo.forma.etiqueta}!` : `¡El rival envió a ${nuevo.forma.etiqueta}!`,
      [{ tipo: 'entrada', uid: nuevo.uid }],
    )
  }
  return { estado: s, frames }
}
