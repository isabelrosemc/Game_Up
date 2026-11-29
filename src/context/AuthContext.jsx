import { createContext, useContext, useState } from 'react'

const CLAVE_SESION = 'levelup_sesion'

const AuthContext = createContext(null)

function leerSesion() {
  try {
    const guardada =
      localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION)
    return guardada ? JSON.parse(guardada) : null
  } catch {
    return null
  }
}

function detectarAlmacenActivo() {
  try {
    if (localStorage.getItem(CLAVE_SESION) !== null) return localStorage
    if (sessionStorage.getItem(CLAVE_SESION) !== null) return sessionStorage
  } catch {
    // Ignorar errores de acceso a storage
  }
  return localStorage
}

function normalizarRol(datosUsuario) {
  if (!datosUsuario) return null
  const bruto = String(
    datosUsuario?.rol ?? datosUsuario?.tipoUsuario ?? ''
  )
    .trim()
    .toUpperCase()

  if (bruto === 'ADMINISTRADOR' || bruto === 'ADMIN') return 'ADMINISTRADOR'
  if (bruto === 'VENDEDOR') return 'VENDEDOR'
  if (bruto === 'CLIENTE') return 'CLIENTE'
  return 'CLIENTE'
}

function construirObjetoSesion(datos, sesionPrevia = null) {
  const baseUsuario =
    datos?.usuario && typeof datos.usuario === 'object'
      ? { ...sesionPrevia, ...datos.usuario }
      : { ...sesionPrevia, ...datos }

  delete baseUsuario.contrasena

  const token =
    datos?.token ??
    datos?.accessToken ??
    datos?.jwt ??
    baseUsuario?.token ??
    baseUsuario?.accessToken ??
    baseUsuario?.jwt ??
    sesionPrevia?.token ??
    null

  const rol =
    datos?.rol ??
    baseUsuario?.rol ??
    baseUsuario?.tipoUsuario ??
    sesionPrevia?.rol ??
    null

  const sesion = {
    ...baseUsuario,
    ...(token ? { token } : {}),
    ...(rol ? { rol } : {}),
  }

  if (
    !sesion.nombre &&
    typeof sesion.nombreCompleto === 'string' &&
    sesion.nombreCompleto.trim()
  ) {
    sesion.nombre = sesion.nombreCompleto.trim().split(/\s+/)[0]
  }

  return sesion
}

export function obtenerTokenSesion() {
  const sesion = leerSesion()
  return sesion?.token ?? sesion?.accessToken ?? sesion?.jwt ?? null
}

export function limpiarSesionLocal() {
  try {
    localStorage.removeItem(CLAVE_SESION)
    sessionStorage.removeItem(CLAVE_SESION)
  } catch {
    // Ignorar errores de storage
  }
}

export function actualizarSesionConRespuestaAuth(respuestaAuth) {
  const previa = leerSesion()
  const sesionActualizada = construirObjetoSesion(respuestaAuth, previa)
  const almacen = detectarAlmacenActivo()
  try {
    almacen.setItem(CLAVE_SESION, JSON.stringify(sesionActualizada))
  } catch {
    // Ignorar errores de storage
  }
  return sesionActualizada
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerSesion)

  const iniciarSesion = (datosUsuario, recordar = true) => {
    const sesion = construirObjetoSesion(datosUsuario)
    limpiarSesionLocal()
    const almacen = recordar ? localStorage : sessionStorage
    almacen.setItem(CLAVE_SESION, JSON.stringify(sesion))
    setUsuario(sesion)
  }

  const cerrarSesion = () => {
    limpiarSesionLocal()
    setUsuario(null)
  }

  const token = usuario?.token ?? null
  const rol = normalizarRol(usuario)
  const esAdmin =
    usuario?.tipoUsuario === 'Administrador' || rol === 'ADMINISTRADOR'
  const esVendedor = rol === 'VENDEDOR'
  const esCliente = rol === 'CLIENTE'

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        rol,
        esAdmin,
        esVendedor,
        esCliente,
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return contexto
}