import type { Credenciales } from '../validaciones/credenciales'

export const API_BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

/** Lo que devuelve el backend en /api/auth/login y /api/auth/register. */
export type Sesion = {
  token: string
  usuario: string
  /** Vencimiento del JWT en milisegundos epoch */
  expiraEn: number
}

const CLAVE_SESION = 'pokeapp.sesion'

export function leerSesion(): Sesion | null {
  try {
    const guardada = localStorage.getItem(CLAVE_SESION)
    if (!guardada) return null
    const sesion = JSON.parse(guardada) as Sesion
    if (!sesion.token || sesion.expiraEn <= Date.now()) {
      localStorage.removeItem(CLAVE_SESION)
      return null
    }
    return sesion
  } catch {
    return null
  }
}

export function guardarSesion(sesion: Sesion) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
}

export function borrarSesion() {
  localStorage.removeItem(CLAVE_SESION)
}

// App registra acá qué hacer cuando el backend rechaza el token (vencido o inválido).
let alExpirarSesion: (() => void) | null = null

export function onSesionExpirada(callback: (() => void) | null) {
  alExpirarSesion = callback
}

/** fetch contra el backend que agrega "Authorization: Bearer <token>" si hay sesión. */
export async function apiFetch(ruta: string, init: RequestInit = {}): Promise<Response> {
  const sesion = leerSesion()
  const headers = new Headers(init.headers)
  if (sesion) headers.set('Authorization', `Bearer ${sesion.token}`)

  const res = await fetch(`${API_BASE}${ruta}`, { ...init, headers })

  if (res.status === 401) {
    borrarSesion()
    alExpirarSesion?.()
  }
  return res
}

async function autenticar(ruta: 'login' | 'register', datos: Credenciales): Promise<Sesion> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/auth/${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: datos.usuario.trim(), password: datos.password }),
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor')
  }

  const cuerpo = (await res.json().catch(() => null)) as (Sesion & { error?: string }) | null
  if (!res.ok || !cuerpo?.token) {
    throw new Error(cuerpo?.error ?? 'No se pudo iniciar sesión')
  }
  return { token: cuerpo.token, usuario: cuerpo.usuario, expiraEn: cuerpo.expiraEn }
}

export const login = (datos: Credenciales) => autenticar('login', datos)
export const registrar = (datos: Credenciales) => autenticar('register', datos)
