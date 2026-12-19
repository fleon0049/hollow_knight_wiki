import { useEffect, useState } from 'react'
import './App.css'
import Login from './components/Login'
import Pokedex from './components/Pokedex'
import Team from './components/Team'
import Combates from './components/combate/Combates'
import {
  borrarSesion,
  guardarSesion,
  leerSesion,
  onSesionExpirada,
  type Sesion,
} from './api/cliente'

type Vista = 'pokedex' | 'equipos' | 'combates'

// setTimeout no acepta más de ~24,8 días; si el token dura más, el 401 del backend cierra la sesión.
const MAX_TIMEOUT_MS = 2_147_483_647

function App() {
  const [sesion, setSesion] = useState<Sesion | null>(() => leerSesion())
  const [vista, setVista] = useState<Vista>('pokedex')

  // Si el backend responde 401 (token vencido o inválido), volvemos al login
  useEffect(() => {
    onSesionExpirada(() => setSesion(null))
    return () => onSesionExpirada(null)
  }, [])

  // Cierra la sesión sola cuando vence el token, aunque no se haga ningún request
  useEffect(() => {
    if (!sesion) return
    const timer = setTimeout(() => {
      if (Date.now() < sesion.expiraEn) return
      borrarSesion()
      setSesion(null)
    }, Math.min(Math.max(0, sesion.expiraEn - Date.now()), MAX_TIMEOUT_MS))
    return () => clearTimeout(timer)
  }, [sesion])

  const handleLogin = (nueva: Sesion) => {
    guardarSesion(nueva)
    setSesion(nueva)
    setVista('pokedex')
  }

  const handleLogout = () => {
    borrarSesion()
    setSesion(null)
  }

  if (!sesion) {
    return (
      <main className="pokemon-app login-screen">
        <Login onLogin={handleLogin} />
      </main>
    )
  }

  return (
    <main className="pokemon-app">
      <header className="app-header">
        <nav className="tabs" aria-label="Secciones">
          <button
            type="button"
            className={vista === 'pokedex' ? 'tab active' : 'tab'}
            aria-current={vista === 'pokedex' ? 'page' : undefined}
            onClick={() => setVista('pokedex')}
          >
            Pokédex
          </button>
          <button
            type="button"
            className={vista === 'equipos' ? 'tab active' : 'tab'}
            aria-current={vista === 'equipos' ? 'page' : undefined}
            onClick={() => setVista('equipos')}
          >
            Mis equipos
          </button>
          <button
            type="button"
            className={vista === 'combates' ? 'tab active' : 'tab'}
            aria-current={vista === 'combates' ? 'page' : undefined}
            onClick={() => setVista('combates')}
          >
            Combates
          </button>
        </nav>
        <div className="user-box">
          <span>
            Entrenador: <strong>{sesion.usuario}</strong>
          </span>
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      {vista === 'pokedex' && <Pokedex />}
      {vista === 'equipos' && <Team />}
      {vista === 'combates' && (
        <Combates entrenador={sesion.usuario} onIrAEquipos={() => setVista('equipos')} />
      )}
    </main>
  )
}

export default App
