import api from './api'
import {
  actualizarSesionConRespuestaAuth,
  limpiarSesionLocal,
} from '../context/AuthContext'

const CLAVE_SESION = 'levelup_sesion'

function leerRespaldoLocal() {
  try {
    const raw =
      localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export async function loginUsuario(credenciales) {
  const payload = {
    correo: credenciales?.correo?.trim() ?? '',
    contrasena: credenciales?.contrasena ?? '',
  }

  try {
    const { data } = await api.post('/auth/login', payload)
    if (data?.token) {
      actualizarSesionConRespuestaAuth(data)
    }
    return data
  } catch (error) {
    const respaldo = leerRespaldoLocal()
    if (
      !error?.response &&
      respaldo &&
      payload.correo &&
      respaldo.correo === payload.correo
    ) {
      return respaldo
    }
    throw error
  }
}

export async function registrarUsuario(datosRegistro) {
  const payload = {
    run: datosRegistro?.run?.trim() ?? '',
    nombre: datosRegistro?.nombre?.trim() ?? '',
    apellidos: datosRegistro?.apellidos?.trim() ?? '',
    correo: datosRegistro?.correo?.trim() ?? '',
    contrasena: datosRegistro?.contrasena ?? '',
    fechaNacimiento: datosRegistro?.fechaNacimiento ?? null,
    region: datosRegistro?.region?.trim() ?? '',
    comuna: datosRegistro?.comuna?.trim() ?? '',
    direccion: datosRegistro?.direccion?.trim() ?? '',
  }

  const { data } = await api.post('/auth/register', payload)
  return data
}

export async function refrescarToken() {
  const { data } = await api.post('/auth/refresh', {})
  if (data?.token) {
    actualizarSesionConRespuestaAuth(data)
  }
  return data
}

export async function logoutUsuario() {
  try {
    await api.post('/auth/logout', {})
  } finally {
    limpiarSesionLocal()
  }
}