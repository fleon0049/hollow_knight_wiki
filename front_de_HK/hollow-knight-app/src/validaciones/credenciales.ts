export type Credenciales = {
  usuario: string
  password: string
}

export type ErroresCredenciales = Partial<Record<keyof Credenciales, string>>

export function validarCredenciales(datos: Credenciales): ErroresCredenciales {
  const errores: ErroresCredenciales = {}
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
