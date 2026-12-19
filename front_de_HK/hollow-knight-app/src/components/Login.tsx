import { useState, type ChangeEvent, type FormEvent } from 'react'
import Panel from './Panel'
import { validarCredenciales } from '../validaciones/credenciales'
import {
  type Credenciales,
} from '../validaciones/credenciales'
import { login, registrar, type Sesion } from '../api/cliente'

type Errores = Partial<Record<keyof Credenciales, string>>
type Modo = 'login' | 'registro'

type LoginProps = {
  onLogin: (sesion: Sesion) => void
}

export default function Login({ onLogin }: LoginProps) {
  const [modo, setModo] = useState<Modo>('login')
  const [datos, setDatos] = useState<Credenciales>({ usuario: '', password: '' })
  const [errores, setErrores] = useState<Errores>({})
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setDatos((prev) => ({ ...prev, [name]: value }))
  }

  const cambiarModo = () => {
    setModo((prev) => (prev === 'login' ? 'registro' : 'login'))
    setErrores({})
    setErrorServidor(null)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrorServidor(null)

    const erroresNuevos = validarCredenciales(datos)
    setErrores(erroresNuevos)

    if (Object.keys(erroresNuevos).length > 0) return

    setEnviando(true)
    try {
      const sesion = modo === 'login' ? await login(datos) : await registrar(datos)
      onLogin(sesion)
    } catch (err) {
      setErrorServidor(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setEnviando(false)
    }
  }

  const esLogin = modo === 'login'

  return (
    <Panel
      eyebrow="Pokédex"
      titulo={esLogin ? 'Entrenador Pokémon' : 'Nuevo entrenador'}
      nivel="h2"
      className="form-panel"
    >
      <form onSubmit={handleSubmit} noValidate>
        <label>
          Usuario
          <input
            name="usuario"
            value={datos.usuario}
            onChange={handleChange}
            autoComplete="username"
          />
        </label>
        {errores.usuario && <p role="alert" className="field-error">{errores.usuario}</p>}

        <label>
          Contraseña
          <input
            name="password"
            type="password"
            value={datos.password}
            onChange={handleChange}
            autoComplete={esLogin ? 'current-password' : 'new-password'}
          />
        </label>
        {errores.password && <p role="alert" className="field-error">{errores.password}</p>}

        {errorServidor && <p role="alert" className="form-error">{errorServidor}</p>}

        <button type="submit" className="btn-primary" disabled={enviando}>
          {enviando ? 'Enviando...' : esLogin ? 'Entrar' : 'Crear cuenta'}
        </button>
      </form>

      <p className="form-switch">
        {esLogin ? '¿No tenés cuenta?' : '¿Ya tenés cuenta?'}{' '}
        <button type="button" className="btn-link" onClick={cambiarModo}>
          {esLogin ? 'Registrate' : 'Iniciá sesión'}
        </button>
      </p>
    </Panel>
  )
}
