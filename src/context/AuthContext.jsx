import { createContext, useContext, useState } from 'react'

const CLAVE_SESION = 'levelup_sesion'

const AuthContext = createContext(null)

function leerSesion() {
  try {
    const guardada = localStorage.getItem(CLAVE_SESION) ?? sessionStorage.getItem(CLAVE_SESION)
    return guardada ? JSON.parse(guardada) : null
  } catch {
    return null
  }
}

export function obtenerTokenSesion() {
  const sesion = leerSesion()
  return sesion?.token ?? sesion?.accessToken ?? sesion?.jwt ?? null
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerSesion)

  const iniciarSesion = (datosUsuario, recordar = true) => {
    const sesion = { ...datosUsuario }
    delete sesion.contrasena

    if (!sesion.token && (sesion.accessToken || sesion.jwt)) {
      sesion.token = sesion.accessToken ?? sesion.jwt
    }

    localStorage.removeItem(CLAVE_SESION)
    sessionStorage.removeItem(CLAVE_SESION)
    const almacen = recordar ? localStorage : sessionStorage
    almacen.setItem(CLAVE_SESION, JSON.stringify(sesion))
    setUsuario(sesion)
  }

  const cerrarSesion = () => {
    localStorage.removeItem(CLAVE_SESION)
    sessionStorage.removeItem(CLAVE_SESION)
    setUsuario(null)
  }

  const token = usuario?.token ?? null
  const esAdmin = usuario?.tipoUsuario === 'Administrador' || usuario?.rol === 'ADMINISTRADOR'

  return (
    <AuthContext.Provider value={{ usuario, token, esAdmin, iniciarSesion, cerrarSesion }}>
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