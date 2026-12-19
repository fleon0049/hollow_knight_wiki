import { useState, type ChangeEvent, type FormEvent } from 'react'
import Panel from './Panel'
import { validarCredenciales } from '../validaciones/credenciales'
import {
  type Credenciales,
} from '../validaciones/credenciales'
type Errores = Partial<Record<keyof Credenciales, string>>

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
