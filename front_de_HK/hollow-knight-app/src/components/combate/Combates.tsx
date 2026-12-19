import { useState } from 'react'
import './combate.css'
import Arena from './Arena'
import ConfigCombate, { type ConfiguracionCombate } from './ConfigCombate'
import VistaPrevia from './VistaPrevia'
import { cargarEquipo, equipoAlAzar } from '../../combate/datos'
import { elegirSeleccion } from '../../combate/ia'
import { REGLAS, type Lado, type PokemonCombate } from '../../combate/motor'

type Equipos = Record<Lado, PokemonCombate[]>

type Paso =
  | { tipo: 'config' }
  | { tipo: 'vista-previa'; config: ConfiguracionCombate; equipos: Equipos }
  | {
      tipo: 'combate'
      config: ConfiguracionCombate
      equipos: Equipos
      seleccion: Equipos
      /** Cambia en cada combate, para que la arena arranque de cero en una revancha */
      semilla: number
    }

type CombatesProps = {
  entrenador: string
  onIrAEquipos: () => void
}

const nuevaSemilla = () => Math.floor(Math.random() * 2 ** 32)

export default function Combates({ entrenador, onIrAEquipos }: CombatesProps) {
  const [paso, setPaso] = useState<Paso>({ tipo: 'config' })
  const [ultimaConfig, setUltimaConfig] = useState<ConfiguracionCombate | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** La CPU elige por el rival (y por vos, en una simulación). Se llama desde eventos, nunca al renderizar. */
  const armarCombate = (config: ConfiguracionCombate, equipos: Equipos, propios: number[] | null): Paso => {
    const cantidad = REGLAS[config.formato].elegir
    const jugador = propios ?? elegirSeleccion(equipos.jugador, equipos.rival, cantidad, Math.random)
    const rival = elegirSeleccion(equipos.rival, equipos.jugador, cantidad, Math.random)
    return {
      tipo: 'combate',
      config,
      equipos,
      seleccion: { jugador: jugador.map((i) => equipos.jugador[i]), rival: rival.map((i) => equipos.rival[i]) },
      semilla: nuevaSemilla(),
    }
  }

  const comenzar = async (config: ConfiguracionCombate) => {
    setError(null)
    setCargando(true)
    setUltimaConfig(config)
    try {
      const nombresRival = config.rival
        ? config.rival.pokemones.map((p) => p.nombre)
        : await equipoAlAzar(Math.random)
      const [jugador, rival] = await Promise.all([
        cargarEquipo(config.equipo.pokemones.map((p) => p.nombre)),
        cargarEquipo(nombresRival),
      ])
      const equipos = { jugador, rival }
      setPaso(config.modo === 'simular' ? armarCombate(config, equipos, null) : { tipo: 'vista-previa', config, equipos })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron preparar los equipos.')
    } finally {
      setCargando(false)
    }
  }

  const nombreRival = (config: ConfiguracionCombate) =>
    config.rival ? `CPU · ${config.rival.nombre}` : 'CPU · equipo al azar'

  if (paso.tipo === 'vista-previa') {
    const { config, equipos } = paso
    return (
      <div className="combates-page">
        <VistaPrevia
          formato={config.formato}
          propios={equipos.jugador}
          rivales={equipos.rival}
          nombreRival={nombreRival(config)}
          onVolver={() => setPaso({ tipo: 'config' })}
          onConfirmar={(indices) => setPaso(armarCombate(config, equipos, indices))}
        />
      </div>
    )
  }

  if (paso.tipo === 'combate') {
    const { config, equipos, seleccion, semilla } = paso
    return (
      <div className="combates-page">
        <Arena
          key={semilla}
          formato={config.formato}
          modo={config.modo}
          equipos={seleccion}
          nombres={{
            jugador: config.modo === 'simular' ? `CPU · ${config.equipo.nombre}` : entrenador,
            rival: nombreRival(config),
          }}
          semilla={semilla}
          onRevancha={() =>
            setPaso(
              config.modo === 'simular' ? armarCombate(config, equipos, null) : { tipo: 'vista-previa', config, equipos },
            )
          }
          onSalir={() => setPaso({ tipo: 'config' })}
        />
      </div>
    )
  }

  return (
    <div className="combates-page">
      <ConfigCombate
        inicial={ultimaConfig}
        cargando={cargando}
        error={error}
        onComenzar={(config) => void comenzar(config)}
        onIrAEquipos={onIrAEquipos}
      />
    </div>
  )
}
