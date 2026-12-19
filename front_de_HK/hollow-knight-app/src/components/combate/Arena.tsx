import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import SpriteCombate from './SpriteCombate'
import TipoPill from '../TipoPill'
import { efectividad } from '../../combate/efectividad'
import { elegirAcciones, elegirReemplazos } from '../../combate/ia'
import {
  activosVivos,
  aplicarReemplazos,
  banca,
  crearCombate,
  crearRng,
  enCampo,
  NIVEL,
  REGLAS,
  puedeMegaevolucionar,
  reemplazosPendientes,
  resolverTurno,
  type Accion,
  type Efecto,
  type EstadoCombate,
  type Formato,
  type Frame,
  type Lado,
  type Luchador,
  type PokemonCombate,
  type Reemplazo,
  type Resultado,
} from '../../combate/motor'
import type { Movimiento, StatCambiable } from '../../combate/movimientos'
import { infoTipo } from '../../pokemon/tipos'
import type { Modo } from './ConfigCombate'

type ArenaProps = {
  formato: Formato
  modo: Modo
  /** Los Pokémon elegidos de cada lado, en orden */
  equipos: Record<Lado, PokemonCombate[]>
  nombres: Record<Lado, string>
  semilla: number
  onRevancha: () => void
  onSalir: () => void
}

type Fase = 'animando' | 'eligiendo' | 'reemplazo' | 'fin'
type Reproduccion = { frames: Frame[]; i: number; final: EstadoCombate }
type Linea = { texto: string; turno?: boolean }

/** Cuánto se muestra cada mensaje, a velocidad x1 */
const DURACION_FRAME = 1300
const VELOCIDADES = [1, 2, 4]

const ESTADOS = {
  quemado: { corto: 'QUE', largo: 'Quemado' },
  paralizado: { corto: 'PAR', largo: 'Paralizado' },
  envenenado: { corto: 'ENV', largo: 'Envenenado' },
} as const

const STATS_CORTOS: Record<StatCambiable, string> = { atk: 'Atq', def: 'Def', spa: 'AtE', spd: 'DfE', spe: 'Vel' }
const CATEGORIAS = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' } as const

// Animaciones con la Web Animations API: no hace falta volver a montar el sprite (y reiniciar el GIF)
const ANIMACIONES: Record<Efecto['tipo'], (lado: Lado) => Keyframe[]> = {
  ataque: (lado) => {
    const x = lado === 'jugador' ? 34 : -34
    const y = lado === 'jugador' ? -18 : 18
    return [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }]
  },
  golpe: () => [
    { transform: 'none', opacity: 1 },
    { transform: 'translateX(-8px)', opacity: 0.3 },
    { transform: 'translateX(8px)', opacity: 1 },
    { transform: 'translateX(-6px)', opacity: 0.3 },
    { transform: 'none', opacity: 1 },
  ],
  mega: () => [
    { filter: 'none', transform: 'scale(1)' },
    { filter: 'brightness(3) saturate(0) drop-shadow(0 0 18px #f0abfc)', transform: 'scale(1.15)' },
    { filter: 'brightness(1.4) drop-shadow(0 0 12px #a5f3fc)', transform: 'scale(0.95)' },
    { filter: 'none', transform: 'scale(1)' },
  ],
  debilitado: () => [
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(40px)', opacity: 0 },
  ],
  entrada: () => [
    { transform: 'scale(0.2)', opacity: 0, filter: 'brightness(4)' },
    { transform: 'scale(1.05)', opacity: 1, filter: 'brightness(1.6)' },
    { transform: 'scale(1)', opacity: 1, filter: 'none' },
  ],
  proteccion: () => [
    { filter: 'none' },
    { filter: 'drop-shadow(0 0 14px #67e8f9) drop-shadow(0 0 4px #ecfeff)' },
    { filter: 'none' },
  ],
  estado: () => [
    { filter: 'none', transform: 'none' },
    { filter: 'sepia(1) saturate(4) hue-rotate(-30deg)', transform: 'translateX(-4px)' },
    { filter: 'none', transform: 'none' },
  ],
  sube: () => [{ filter: 'none' }, { filter: 'brightness(1.6) drop-shadow(0 0 10px #fca5a5)' }, { filter: 'none' }],
  baja: () => [{ filter: 'none' }, { filter: 'brightness(0.7) drop-shadow(0 0 10px #93c5fd)' }, { filter: 'none' }],
}

function colorPs(fraccion: number): string {
  if (fraccion > 0.5) return '#4ade80'
  if (fraccion > 0.2) return '#facc15'
  return '#f87171'
}

function eficacia(mov: Movimiento, objetivo: Luchador): { texto: string; clase: string } | null {
  if (mov.categoria === 'estado') return null
  const ef = efectividad(mov.tipo, objetivo.forma.tipos)
  if (ef === 0) return { texto: 'No afecta', clase: 'nulo' }
  if (ef > 1) return { texto: `Muy eficaz ×${ef}`, clase: 'super' }
  if (ef < 1) return { texto: `Poco eficaz ×${ef}`, clase: 'poco' }
  return { texto: 'Eficaz', clase: 'normal' }
}

function urlsSprite(l: Luchador): Array<string | null> {
  const s = l.forma.sprites
  return l.lado === 'jugador'
    ? [s.espaldaAnimado, s.espalda, s.frenteAnimado, s.frente, s.artwork]
    : [s.frenteAnimado, s.frente, s.artwork]
}

function Puesto({ luchador, efecto, claveFrame }: { luchador: Luchador | null; efecto?: Efecto; claveFrame: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const tipoEfecto = efecto?.tipo

  useEffect(() => {
    if (!tipoEfecto || !luchador || !ref.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animacion = ref.current.animate(ANIMACIONES[tipoEfecto](luchador.lado), {
      duration: tipoEfecto === 'mega' ? 900 : 520,
      easing: 'ease-out',
      fill: tipoEfecto === 'debilitado' ? 'forwards' : 'none',
    })
    return () => animacion.cancel()
    // claveFrame vuelve a disparar la animación aunque el efecto se repita en dos frames seguidos
  }, [tipoEfecto, claveFrame, luchador])

  // Durante el frame en que se debilita se ve la animación; después, ya no está
  const visible = luchador !== null && (luchador.hp > 0 || tipoEfecto === 'debilitado')

  return (
    <div className={`puesto${luchador?.esMega ? ' es-mega' : ''}`}>
      <div className="plataforma" aria-hidden="true" />
      <div ref={ref} className="puesto-sprite">
        {visible && luchador && (
          <SpriteCombate key={luchador.forma.nombre + luchador.uid} urls={urlsSprite(luchador)} alt={luchador.forma.etiqueta} />
        )}
      </div>
    </div>
  )
}

function Ficha({ luchador }: { luchador: Luchador }) {
  const fraccion = luchador.hp / luchador.hpMax
  const porcentaje = Math.ceil(fraccion * 100)
  const cambios = (Object.entries(luchador.cambios) as Array<[StatCambiable, number]>).filter(([, v]) => v !== 0)
  return (
    <div className={`ficha ficha-${luchador.lado}${luchador.hp <= 0 ? ' caida' : ''}`}>
      <div className="ficha-cabecera">
        <span className="ficha-nombre">{luchador.forma.etiqueta}</span>
        {luchador.esMega && <span className="ficha-mega">MEGA</span>}
        <span className="ficha-nivel">Nv. {NIVEL}</span>
      </div>
      <div
        className="hp-barra"
        role="meter"
        aria-label={`PS de ${luchador.forma.etiqueta}`}
        aria-valuemin={0}
        aria-valuemax={luchador.hpMax}
        aria-valuenow={luchador.hp}
      >
        <span style={{ width: `${fraccion * 100}%`, background: colorPs(fraccion) }} />
      </div>
      <div className="ficha-pie">
        {luchador.estado && (
          <span className={`ficha-estado estado-${luchador.estado}`} title={ESTADOS[luchador.estado].largo}>
            {ESTADOS[luchador.estado].corto}
          </span>
        )}
        {cambios.map(([stat, v]) => (
          <span key={stat} className={`ficha-cambio ${v > 0 ? 'sube' : 'baja'}`}>
            {STATS_CORTOS[stat]} {v > 0 ? `+${v}` : `−${-v}`}
          </span>
        ))}
        <span className="ficha-ps">
          {luchador.lado === 'jugador' ? `${luchador.hp}/${luchador.hpMax}` : `${porcentaje} %`}
        </span>
      </div>
    </div>
  )
}

function Indicador({ estado, lado, nombre }: { estado: EstadoCombate; lado: Lado; nombre: string }) {
  const { equipo } = estado.lados[lado]
  const quedan = equipo.filter((l) => l.hp > 0).length
  return (
    <div className={`indicador indicador-${lado}`}>
      <span className="indicador-nombre">{nombre}</span>
      <span className="indicador-bolas" role="img" aria-label={`Le quedan ${quedan} de ${equipo.length} Pokémon`}>
        {equipo.map((l) => (
          <span key={l.uid} className={l.hp > 0 ? 'bola' : 'bola fuera'} />
        ))}
      </span>
      {estado.lados[lado].megaUsada && <span className="indicador-mega">Mega usada</span>}
    </div>
  )
}

function BotonPokemon({ luchador, onClick }: { luchador: Luchador; onClick: () => void }) {
  return (
    <button type="button" className="boton-pokemon" onClick={onClick}>
      {luchador.forma.sprites.frente && <img src={luchador.forma.sprites.frente} alt="" width={56} height={56} />}
      <span>
        <strong>{luchador.forma.etiqueta}</strong>
        <span className="hp-barra chica" aria-hidden="true">
          <span
            style={{
              width: `${(luchador.hp / luchador.hpMax) * 100}%`,
              background: colorPs(luchador.hp / luchador.hpMax),
            }}
          />
        </span>
        <small>
          PS {luchador.hp}/{luchador.hpMax}
        </small>
      </span>
    </button>
  )
}

export default function Arena({ formato, modo, equipos, nombres, semilla, onRevancha, onSalir }: ArenaProps) {
  const [rng] = useState(() => crearRng(semilla))
  const [repro, setRepro] = useState<Reproduccion>(() => {
    const inicio = crearCombate(formato, equipos)
    return { frames: inicio.frames, i: 0, final: inicio.estado }
  })
  const [fase, setFase] = useState<Fase>('animando')
  const [historial, setHistorial] = useState<Linea[]>([])
  const [elecciones, setElecciones] = useState<Accion[]>([])
  const [esperandoObjetivo, setEsperandoObjetivo] = useState<number | null>(null)
  const [mega, setMega] = useState<string | null>(null)
  const [viendoBanca, setViendoBanca] = useState(false)
  const [reemplazos, setReemplazos] = useState<Reemplazo[]>([])
  const [pausado, setPausado] = useState(false)
  const [velocidad, setVelocidad] = useState(modo === 'simular' ? 2 : 1)
  const registro = useRef<HTMLOListElement>(null)

  const estado = repro.final
  const frame = fase === 'animando' ? repro.frames[repro.i] : undefined
  const vista = frame?.estado ?? estado

  const reproducir = (r: Resultado) => {
    setRepro({ frames: r.frames, i: 0, final: r.estado })
    setFase('animando')
  }

  const jugarTurno = (actual: EstadoCombate, accionesJugador: Accion[]) => {
    const acciones = [...accionesJugador, ...elegirAcciones(actual, 'rival', rng)]
    setHistorial((h) => [...h, { texto: `Turno ${actual.turno}`, turno: true }])
    reproducir(resolverTurno(actual, acciones, rng))
  }

  /** Qué pasa cuando terminan de mostrarse los mensajes: reemplazos, otro turno o el final. */
  const continuar = (final: EstadoCombate) => {
    if (final.ganador) {
      setFase('fin')
      return
    }
    const pendientesJugador = reemplazosPendientes(final, 'jugador')
    const pendientesRival = reemplazosPendientes(final, 'rival')
    if (pendientesJugador.length > 0 && modo === 'jugar') {
      setReemplazos([])
      setFase('reemplazo')
      return
    }
    if (pendientesJugador.length > 0 || pendientesRival.length > 0) {
      reproducir(
        aplicarReemplazos(final, [
          ...elegirReemplazos(final, 'jugador', pendientesJugador),
          ...elegirReemplazos(final, 'rival', pendientesRival),
        ]),
      )
      return
    }
    if (modo === 'simular') {
      jugarTurno(final, elegirAcciones(final, 'jugador', rng))
      return
    }
    setElecciones([])
    setEsperandoObjetivo(null)
    setMega(null)
    setViendoBanca(false)
    setFase('eligiendo')
  }

  const siguienteFrame = () => {
    if (fase !== 'animando') return
    if (repro.i < repro.frames.length - 1) {
      setRepro({ ...repro, i: repro.i + 1 })
      return
    }
    setHistorial((h) => [...h, ...repro.frames.map((f) => ({ texto: f.texto }))])
    continuar(repro.final)
  }

  const alVencerElTiempo = useEffectEvent(() => siguienteFrame())

  useEffect(() => {
    if (fase !== 'animando' || pausado) return
    const timer = setTimeout(alVencerElTiempo, DURACION_FRAME / velocidad)
    return () => clearTimeout(timer)
  }, [fase, pausado, velocidad, repro])

  const lineas: Linea[] = [
    ...historial,
    ...(fase === 'animando' ? repro.frames.slice(0, repro.i + 1).map((f) => ({ texto: f.texto })) : []),
  ]

  useEffect(() => {
    const lista = registro.current
    if (lista) lista.scrollTop = lista.scrollHeight
  }, [lineas.length])

  // ---------- Elecciones del jugador ----------
  const actores = activosVivos(estado, 'jugador')
  const actor = fase === 'eligiendo' ? actores[elecciones.length] : undefined
  const rivalesVivos = activosVivos(estado, 'rival')
  const megaYaElegida = elecciones.some((a) => a.tipo === 'movimiento' && a.mega)
  const puedeMega = actor !== undefined && puedeMegaevolucionar(estado, actor) && !megaYaElegida
  const yaEntran = elecciones.flatMap((a) => (a.tipo === 'cambio' ? [a.entra] : []))
  const opcionesCambio = banca(estado, 'jugador').filter((i) => !yaEntran.includes(i))

  const elegir = (accion: Accion) => {
    const nuevas = [...elecciones, accion]
    setEsperandoObjetivo(null)
    setMega(null)
    setViendoBanca(false)
    if (nuevas.length >= actores.length) {
      setElecciones([])
      jugarTurno(estado, nuevas)
    } else {
      setElecciones(nuevas)
    }
  }

  const elegirMovimiento = (i: number) => {
    if (!actor) return
    const mov = actor.movimientos[i]
    if (mov.objetivo === 'uno' && rivalesVivos.length > 1) {
      setEsperandoObjetivo(i)
      return
    }
    elegir({ tipo: 'movimiento', actor: actor.uid, movimiento: i, objetivo: rivalesVivos[0]?.uid, mega: mega ?? undefined })
  }

  const volver = () => {
    if (esperandoObjetivo !== null || viendoBanca) {
      setEsperandoObjetivo(null)
      setViendoBanca(false)
      return
    }
    setElecciones((e) => e.slice(0, -1))
    setMega(null)
  }

  // ---------- Reemplazos del jugador ----------
  const pendientes = fase === 'reemplazo' ? reemplazosPendientes(estado, 'jugador') : []
  const posicionAReemplazar = pendientes[reemplazos.length]
  const opcionesReemplazo = banca(estado, 'jugador').filter((i) => !reemplazos.some((r) => r.entra === i))

  const elegirReemplazo = (entra: number) => {
    const nuevos: Reemplazo[] = [...reemplazos, { lado: 'jugador', posicion: posicionAReemplazar, entra }]
    if (nuevos.length < pendientes.length) {
      setReemplazos(nuevos)
      return
    }
    setReemplazos([])
    reproducir(
      aplicarReemplazos(estado, [...nuevos, ...elegirReemplazos(estado, 'rival', reemplazosPendientes(estado, 'rival'))]),
    )
  }

  // ---------- Pantalla ----------
  const efectoDe = (uid: string) => frame?.efectos.find((e) => e.uid === uid)
  // Las plataformas se ven desde el primer mensaje, antes de que salgan los Pokémon
  const puestos = (lado: Lado) => {
    const actuales = enCampo(vista, lado)
    return Array.from({ length: REGLAS[formato].activos }, (_, pos) => actuales[pos] ?? null)
  }
  const texto =
    frame?.texto ??
    (fase === 'eligiendo' && actor
      ? `¿Qué debería hacer ${actor.forma.etiqueta}?`
      : fase === 'reemplazo'
        ? '¿Qué Pokémon vas a mandar al campo?'
        : fase === 'fin'
          ? estado.ganador === 'empate'
            ? '¡El combate terminó en empate!'
            : `¡${nombres[estado.ganador ?? 'jugador']} ganó el combate!`
          : '')

  const resultado =
    estado.ganador === 'empate'
      ? { titulo: 'Empate', clase: 'empate' }
      : modo === 'simular'
        ? { titulo: `Ganó ${nombres[estado.ganador ?? 'jugador']}`, clase: 'victoria' }
        : estado.ganador === 'jugador'
          ? { titulo: '¡Ganaste!', clase: 'victoria' }
          : { titulo: 'Perdiste', clase: 'derrota' }

  return (
    <section className={`combate combate-${formato}`} aria-label="Combate">
      <div className="combate-principal">
        <div className="combate-barra">
          <span className="combate-etiqueta">
            {formato === 'individual' ? 'Individual · 1 vs 1' : 'Dobles · 2 vs 2'}
            {modo === 'simular' && ' · Simulación'}
          </span>
          <span className="combate-turno">Turno {vista.turno}</span>
          <div className="combate-controles">
            {modo === 'simular' && fase !== 'fin' && (
              <button type="button" className="control" onClick={() => setPausado((p) => !p)}>
                {pausado ? 'Reanudar' : 'Pausa'}
              </button>
            )}
            <div className="control-velocidad" role="group" aria-label="Velocidad de los mensajes">
              {VELOCIDADES.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="control"
                  aria-pressed={velocidad === v}
                  onClick={() => setVelocidad(v)}
                >
                  ×{v}
                </button>
              ))}
            </div>
            <button type="button" className="control" onClick={onSalir}>
              Salir
            </button>
          </div>
        </div>

        <div className="arena">
          <div className="arena-cielo" aria-hidden="true" />
          <div className="arena-piso" aria-hidden="true" />

          <Indicador estado={vista} lado="rival" nombre={nombres.rival} />
          <Indicador estado={vista} lado="jugador" nombre={nombres.jugador} />

          <div className="fichas fichas-rival">
            {enCampo(vista, 'rival').map((l, pos) =>
              l && (l.hp > 0 || efectoDe(l.uid)?.tipo === 'debilitado') ? <Ficha key={pos} luchador={l} /> : null,
            )}
          </div>
          <div className="fichas fichas-jugador">
            {enCampo(vista, 'jugador').map((l, pos) =>
              l && (l.hp > 0 || efectoDe(l.uid)?.tipo === 'debilitado') ? <Ficha key={pos} luchador={l} /> : null,
            )}
          </div>

          <div className="campo campo-rival">
            {puestos('rival').map((l, pos) => (
              <Puesto key={pos} luchador={l} efecto={l ? efectoDe(l.uid) : undefined} claveFrame={repro.i} />
            ))}
          </div>
          <div className="campo campo-jugador">
            {puestos('jugador').map((l, pos) => (
              <Puesto key={pos} luchador={l} efecto={l ? efectoDe(l.uid) : undefined} claveFrame={repro.i} />
            ))}
          </div>

          {fase === 'fin' && (
            <div className={`resultado ${resultado.clase}`}>
              <strong>{resultado.titulo}</strong>
            </div>
          )}
        </div>

        {/* Con el mouse se puede hacer clic en todo el cuadro; con el teclado, en el botón ▸ */}
        <div className={`mensaje${fase === 'animando' ? ' avanzable' : ''}`} onClick={siguienteFrame}>
          <p aria-live="polite">{texto}</p>
          {fase === 'animando' && (
            <button
              type="button"
              className="mensaje-siguiente"
              aria-label="Siguiente mensaje"
              onClick={(e) => {
                // Si no, el clic sube al cuadro y salta dos mensajes
                e.stopPropagation()
                siguienteFrame()
              }}
            >
              ▸
            </button>
          )}
        </div>

        {fase === 'eligiendo' && actor && (
          <div className="acciones" aria-label={`Acciones de ${actor.forma.etiqueta}`}>
            <div className="acciones-cabecera">
              <span>
                {actores.length > 1 && (
                  <span className="acciones-paso">
                    {elecciones.length + 1}/{actores.length}
                  </span>
                )}
                {esperandoObjetivo !== null
                  ? `¿A quién ataca con ${actor.movimientos[esperandoObjetivo].nombre}?`
                  : viendoBanca
                    ? `¿Quién entra por ${actor.forma.etiqueta}?`
                    : `Movimientos de ${actor.forma.etiqueta}`}
              </span>
              <span className="acciones-botones">
                {(elecciones.length > 0 || esperandoObjetivo !== null || viendoBanca) && (
                  <button type="button" className="btn-secondary" onClick={volver}>
                    Atrás
                  </button>
                )}
                {!viendoBanca && esperandoObjetivo === null && opcionesCambio.length > 0 && (
                  <button type="button" className="btn-secondary" onClick={() => setViendoBanca(true)}>
                    Cambiar
                  </button>
                )}
              </span>
            </div>

            {esperandoObjetivo !== null && (
              <div className="objetivos">
                {rivalesVivos.map((r) => {
                  const ef = eficacia(actor.movimientos[esperandoObjetivo], r)
                  return (
                    <button
                      key={r.uid}
                      type="button"
                      className="objetivo"
                      onClick={() =>
                        elegir({
                          tipo: 'movimiento',
                          actor: actor.uid,
                          movimiento: esperandoObjetivo,
                          objetivo: r.uid,
                          mega: mega ?? undefined,
                        })
                      }
                    >
                      {r.forma.sprites.frente && <img src={r.forma.sprites.frente} alt="" width={56} height={56} />}
                      <strong>{r.forma.etiqueta}</strong>
                      {ef && <span className={`eficacia ${ef.clase}`}>{ef.texto}</span>}
                    </button>
                  )
                })}
              </div>
            )}

            {viendoBanca && (
              <div className="banca">
                {opcionesCambio.map((i) => (
                  <BotonPokemon
                    key={i}
                    luchador={estado.lados.jugador.equipo[i]}
                    onClick={() => elegir({ tipo: 'cambio', actor: actor.uid, entra: i })}
                  />
                ))}
              </div>
            )}

            {esperandoObjetivo === null && !viendoBanca && (
              <>
                {puedeMega && (
                  <div className="megas">
                    {actor.megas.map((m) => (
                      <button
                        key={m.nombre}
                        type="button"
                        className="boton-mega"
                        aria-pressed={mega === m.nombre}
                        onClick={() => setMega((actual) => (actual === m.nombre ? null : m.nombre))}
                      >
                        <span className="boton-mega-icono" aria-hidden="true" />
                        {actor.megas.length > 1 ? `Megaevolucionar en ${m.etiqueta}` : 'Megaevolucionar'}
                      </button>
                    ))}
                  </div>
                )}
                <div className="movimientos">
                  {actor.movimientos.map((mov, i) => {
                    const { fondo } = infoTipo(mov.tipo)
                    const objetivos = mov.objetivo === 'propio' ? [] : rivalesVivos
                    return (
                      <button
                        key={mov.nombre}
                        type="button"
                        className="movimiento"
                        style={{ '--tipo': fondo } as CSSProperties}
                        onClick={() => elegirMovimiento(i)}
                      >
                        <span className="movimiento-nombre">{mov.nombre}</span>
                        <span className="movimiento-datos">
                          <TipoPill tipo={mov.tipo} />
                          <span>{CATEGORIAS[mov.categoria]}</span>
                          {mov.poder > 0 && <span>Poder {mov.poder}</span>}
                          {mov.precision !== null && mov.poder > 0 && <span>Prec. {mov.precision}</span>}
                          {mov.prioridad > 0 && <span>Prioridad +{mov.prioridad}</span>}
                          {mov.objetivo === 'rivales' && formato === 'dobles' && <span>A los 2 rivales</span>}
                          {mov.objetivo === 'todos' && formato === 'dobles' && <span>A todos (también al compañero)</span>}
                        </span>
                        <span className="movimiento-eficacia">
                          {objetivos.map((r) => {
                            const ef = eficacia(mov, r)
                            return ef ? (
                              <span key={r.uid} className={`eficacia ${ef.clase}`} title={`Contra ${r.forma.etiqueta}`}>
                                {formato === 'dobles' ? `${r.forma.etiqueta.replace(/^Mega /, '')}: ` : ''}
                                {ef.texto}
                              </span>
                            ) : null
                          })}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {fase === 'reemplazo' && posicionAReemplazar !== undefined && (
          <div className="acciones">
            <div className="acciones-cabecera">
              <span>Elegí quién entra al campo</span>
            </div>
            <div className="banca">
              {opcionesReemplazo.map((i) => (
                <BotonPokemon key={i} luchador={estado.lados.jugador.equipo[i]} onClick={() => elegirReemplazo(i)} />
              ))}
            </div>
          </div>
        )}

        {fase === 'fin' && (
          <div className="acciones acciones-fin">
            <button type="button" className="btn-primary" onClick={onRevancha}>
              {modo === 'simular' ? 'Otra simulación' : 'Revancha'}
            </button>
            <button type="button" className="btn-secondary" onClick={onSalir}>
              Nuevo combate
            </button>
          </div>
        )}
      </div>

      <aside className="registro" aria-label="Registro del combate">
        <h3>Registro</h3>
        <ol ref={registro}>
          {lineas.map((linea, i) => (
            <li key={i} className={linea.turno ? 'registro-turno' : undefined}>
              {linea.texto}
            </li>
          ))}
        </ol>
      </aside>
    </section>
  )
}
