import api, { renovarSesion } from './api'
import { limpiarSesionLocal } from './sessionStore'

export async function loginUsuario(credenciales) {
  const { data } = await api.post('/auth/login', {
    correo: credenciales?.correo?.trim().toLowerCase() ?? '',
    contrasena: credenciales?.contrasena ?? '',
  })
  if (!data?.token || !data?.usuario || !data?.rol) {
    throw new Error('El backend no devolvió los datos necesarios para iniciar sesión.')
  }
  return data
}

export async function registrarUsuario(datosRegistro) {
  const { data } = await api.post('/auth/register', {
    run: datosRegistro?.run?.trim() ?? '',
    nombre: datosRegistro?.nombre?.trim() ?? '',
    apellidos: datosRegistro?.apellidos?.trim() ?? '',
    correo: datosRegistro?.correo?.trim().toLowerCase() ?? '',
    contrasena: datosRegistro?.contrasena ?? '',
    fechaNacimiento: datosRegistro?.fechaNacimiento ?? null,
    region: datosRegistro?.region?.trim() ?? '',
    comuna: datosRegistro?.comuna?.trim() ?? '',
    direccion: datosRegistro?.direccion?.trim() ?? '',
  })
  return data
}

export async function refrescarToken() {
  return renovarSesion()
}

export async function logoutUsuario() {
  try {
    await api.post('/auth/logout', {})
  } finally {
    limpiarSesionLocal()
  }
}
