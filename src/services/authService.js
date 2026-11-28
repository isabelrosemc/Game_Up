import api from './api'

const CLAVE_SESION = 'levelup_sesion'

function leerRespaldoLocal() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export async function loginUsuario(credenciales) {
  try {
    const { data } = await api.post('/auth/login', credenciales)
    return data
  } catch (error) {
    // Respaldo temporal mientras el endpoint de login/JWT esté en desarrollo
    const respaldo = leerRespaldoLocal()
    if (respaldo && credenciales?.correo && respaldo.correo === credenciales.correo) {
      return respaldo
    }
    throw error
  }
}

export async function registrarUsuario(datosRegistro) {
  const { data } = await api.post('/auth/register', datosRegistro)
  return data
}