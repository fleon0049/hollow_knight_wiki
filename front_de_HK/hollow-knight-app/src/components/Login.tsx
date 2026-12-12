import { useState, type ChangeEvent, type FormEvent } from 'react'
import Panel from './Panel'
import {
  type validarCredenciales,
  type Credenciales,
  type ErroresCredenciales,
} from '../validaciones/credenciales'
type Errores = Partial<Record<keyof Credenciales, string>>

export function validarCredenciales(datos: Credenciales): Errores {
  const [errores, setErrores] = useState<ErroresCredenciales>({})
  const usuario = datos.usuario.trim()

  if (usuario.length === 0) {
    errores.usuario = 'Ingresá tu nombre de entrenador'
  } else if (usuario.length < 3) {
    errores.usuario = 'Debe tener al menos 3 caracteres'
  } else if (!/^[a-zA-Z0-9_]+$/.test(usuario)) {
    errores.usuario = 'Solo letras, números y guion bajo'
  }

  if (datos.password.length === 0) {
    errores.password = 'Ingresá tu contraseña'
  } else if (datos.password.length < 6) {
    errores.password = 'Debe tener al menos 6 caracteres'
  }

  return errores
}
type LoginProps = {
  onLogin: (usuario: string) => void
}

export default function Login({ onLogin }: LoginProps) {
  const [datos, setDatos] = useState<Credenciales>({ usuario: '', password: '' })
  const [errores, setErrores] = useState<Errores>({})
  const [enviando, setEnviando] = useState(false)

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setDatos((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const erroresNuevos = validarCredenciales(datos)
    setErrores(erroresNuevos)

    if (Object.keys(erroresNuevos).length > 0) return

    // Acá va la llamada a tu backend (POST /api/login). Por ahora simulamos una demora.
    setEnviando(true)
    setTimeout(() => {
      setEnviando(false)
      onLogin(datos.usuario.trim())
    }, 500)
  }

  return (
    <Panel eyebrow="Pokédex" titulo="Entrenador Pokémon" nivel="h2" className="form-panel">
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
        {errores.usuario && <p role="alert">{errores.usuario}</p>}

        <label>
          Contraseña
          <input
            name="password"
            type="password"
            value={datos.password}
            onChange={handleChange}
            autoComplete="current-password"
          />
        </label>
        {errores.password && <p role="alert">{errores.password}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </Panel>
  )
}
