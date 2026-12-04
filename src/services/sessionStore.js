// Sesión de acceso: NUNCA guardar contraseñas ni refresh tokens en storage.
const CLAVE_SESION = 'levelup_sesion'
const EVENTO_SESION = 'levelup:sesion-actualizada'
const ROLES = ['CLIENTE', 'VENDEDOR', 'ADMINISTRADOR']

function notificar() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENTO_SESION))
  }
}

export function leerSesion() {
  try {
    const texto = localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION)
    if (!texto) return null
    const sesion = JSON.parse(texto)
    if (typeof sesion?.token !== 'string' || !ROLES.includes(sesion?.rol) || !sesion?.id) {
      limpiarSesionLocal()
      return null
    }
    return sesion
  } catch {
    return null
  }
}

export function obtenerTokenSesion() {
  return leerSesion()?.token ?? null
}

export function limpiarSesionLocal() {
  try {
    localStorage.removeItem(CLAVE_SESION)
    sessionStorage.removeItem(CLAVE_SESION)
  } finally {
    notificar()
  }
}

export function guardarSesionDeAuth(respuesta, recordar = true) {
  const token = respuesta?.token
  const datosUsuario = respuesta?.usuario
  const rol = String(respuesta?.rol ?? datosUsuario?.rol ?? '').toUpperCase()
  if (typeof token !== 'string' || !token || !datosUsuario?.id || !ROLES.includes(rol)) {
    throw new Error('El servidor no entregó una sesión válida.')
  }

  // Solo datos de identidad y acceso proporcionados por el backend.
  const sesion = {
    id: datosUsuario.id,
    run: datosUsuario.run,
    nombre: datosUsuario.nombre,
    apellidos: datosUsuario.apellidos,
    correo: datosUsuario.correo,
    rol,
    descuentoDuoc: Boolean(datosUsuario.descuentoDuoc),
    token,
  }

  localStorage.removeItem(CLAVE_SESION)
  sessionStorage.removeItem(CLAVE_SESION)
  ;(recordar ? localStorage : sessionStorage).setItem(CLAVE_SESION, JSON.stringify(sesion))
  notificar()
  return sesion
}

export function actualizarSesionConRespuestaAuth(respuesta) {
  // Conservar si se marcó 'Recordar mi sesión' durante el login.
  const recordar = localStorage.getItem(CLAVE_SESION) !== null
  return guardarSesionDeAuth(respuesta, recordar)
}

export const EVENTO_CAMBIO_SESION = EVENTO_SESION
