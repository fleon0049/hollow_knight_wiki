import { useEffect, useState } from 'react'
import { pedirEquipos, type EquipoGuardado } from '../../combate/datos'
import { REGLAS, type Formato } from '../../combate/motor'

export type Modo = 'jugar' | 'simular'

export type ConfiguracionCombate = {
  formato: Formato
  modo: Modo
  equipo: EquipoGuardado
  /** null: un equipo al azar */
  rival: EquipoGuardado | null
}

type ConfigCombateProps = {
  inicial: ConfiguracionCombate | null
  cargando: boolean
  error: string | null
  onComenzar: (config: ConfiguracionCombate) => void
  onIrAEquipos: () => void
}

const FORMATOS: Array<{ id: Formato; titulo: string; detalle: string }> = [
  { id: 'individual', titulo: 'Individual · 1 vs 1', detalle: 'Cada uno elige 3 de sus 6 Pokémon. Pelea uno a la vez.' },
  { id: 'dobles', titulo: 'Dobles · 2 vs 2', detalle: 'Cada uno elige 4 de sus 6 Pokémon. Pelean dos a la vez.' },
]

const MODOS: Array<{ id: Modo; titulo: string; detalle: string }> = [
  { id: 'jugar', titulo: 'Jugar contra la CPU', detalle: 'Vos elegís tus Pokémon y cada movimiento.' },
  { id: 'simular', titulo: 'Ver una simulación', detalle: 'La CPU maneja los dos equipos y vos mirás.' },
]

function MiniEquipo({ equipo }: { equipo: EquipoGuardado }) {
  return (
    <span className="mini-equipo" aria-hidden="true">
      {equipo.pokemones.map((p) =>
        p.sprite ? <img key={p.nombre} src={p.sprite} alt="" width={40} height={40} /> : null,
      )}
    </span>
  )
}

export default function ConfigCombate({ inicial, cargando, error, onComenzar, onIrAEquipos }: ConfigCombateProps) {
  const [equipos, setEquipos] = useState<EquipoGuardado[] | null>(null)
  const [errorEquipos, setErrorEquipos] = useState<string | null>(null)
  const [formato, setFormato] = useState<Formato>(inicial?.formato ?? 'individual')
  const [modo, setModo] = useState<Modo>(inicial?.modo ?? 'jugar')
  const [equipoId, setEquipoId] = useState<number | null>(inicial?.equipo.id ?? null)
  // 'azar' o el id de uno de tus equipos
  const [rivalId, setRivalId] = useState<number | 'azar'>(inicial?.rival?.id ?? 'azar')

  useEffect(() => {
    let ignorar = false
    pedirEquipos()
      .then((data) => {
        if (!ignorar) setEquipos(data)
      })
      .catch((err: unknown) => {
        if (!ignorar) setErrorEquipos(err instanceof Error ? err.message : 'No se pudieron cargar tus equipos.')
      })
    return () => {
      ignorar = true
    }
  }, [])

  const minimo = REGLAS[formato].elegir
  const alcanza = (eq: EquipoGuardado) => eq.pokemones.length >= minimo
  const equipo = equipos?.find((eq) => eq.id === equipoId && alcanza(eq)) ?? null
  const rival = rivalId === 'azar' ? null : (equipos?.find((eq) => eq.id === rivalId && alcanza(eq)) ?? null)
  const listo = equipo !== null && (rivalId === 'azar' || rival !== null)

  return (
    <section className="panel combate-config" aria-labelledby="combate-config-titulo">
      <p className="eyebrow">Simulador</p>
      <h2 id="combate-config-titulo">Combates Pokémon</h2>
      <p className="combate-intro">
        Combates a nivel 50 con la vista previa de los equipos. Cada lado puede megaevolucionar a un
        Pokémon una vez por combate.
      </p>

      <fieldset className="opciones">
        <legend>Formato</legend>
        <div className="opciones-grid">
          {FORMATOS.map((f) => (
            <button
              key={f.id}
              type="button"
              className="opcion"
              aria-pressed={formato === f.id}
              onClick={() => setFormato(f.id)}
            >
              <strong>{f.titulo}</strong>
              <span>{f.detalle}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="opciones">
        <legend>Modo</legend>
        <div className="opciones-grid">
          {MODOS.map((m) => (
            <button
              key={m.id}
              type="button"
              className="opcion"
              aria-pressed={modo === m.id}
              onClick={() => setModo(m.id)}
            >
              <strong>{m.titulo}</strong>
              <span>{m.detalle}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {errorEquipos && (
        <p role="alert" className="form-error">
          {errorEquipos}
        </p>
      )}
      {!equipos && !errorEquipos && <p className="status">Cargando tus equipos...</p>}

      {equipos && equipos.length === 0 && (
        <div className="combate-sin-equipos">
          <p>Para combatir necesitás un equipo guardado con al menos {minimo} Pokémon.</p>
          <button type="button" className="btn-primary" onClick={onIrAEquipos}>
            Armar un equipo
          </button>
        </div>
      )}

      {equipos && equipos.length > 0 && (
        <>
          <fieldset className="opciones">
            <legend>Tu equipo</legend>
            <div className="opciones-grid equipos">
              {equipos.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  className="opcion opcion-equipo"
                  aria-pressed={equipo?.id === eq.id}
                  disabled={!alcanza(eq)}
                  onClick={() => setEquipoId(eq.id)}
                >
                  <strong>{eq.nombre}</strong>
                  <MiniEquipo equipo={eq} />
                  {!alcanza(eq) && <span>Necesita al menos {minimo} Pokémon</span>}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="opciones">
            <legend>Equipo rival</legend>
            <div className="opciones-grid equipos">
              <button
                type="button"
                className="opcion opcion-equipo"
                aria-pressed={rivalId === 'azar'}
                onClick={() => setRivalId('azar')}
              >
                <strong>Al azar</strong>
                <span>Seis Pokémon de la Pokédex; dos pueden megaevolucionar.</span>
              </button>
              {equipos.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  className="opcion opcion-equipo"
                  aria-pressed={rival?.id === eq.id}
                  disabled={!alcanza(eq)}
                  onClick={() => setRivalId(eq.id)}
                >
                  <strong>{eq.nombre}</strong>
                  <MiniEquipo equipo={eq} />
                </button>
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}

          <div className="combate-config-acciones">
            <button
              type="button"
              className="btn-primary"
              disabled={!listo || cargando}
              onClick={() => equipo && onComenzar({ formato, modo, equipo, rival })}
            >
              {cargando ? 'Preparando equipos...' : modo === 'jugar' ? 'Ir a la vista previa' : 'Comenzar simulación'}
            </button>
            {!equipo && <span className="combate-ayuda">Elegí tu equipo para seguir.</span>}
          </div>
        </>
      )}
    </section>
  )
}
