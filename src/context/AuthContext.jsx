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

function normalizarRol(datosUsuario) {
  if (!datosUsuario) return null
  const bruto = String(datosUsuario?.rol ?? datosUsuario?.tipoUsuario ?? '')
    .trim()
    .toUpperCase()

  if (bruto === 'ADMINISTRADOR' || bruto === 'ADMIN') return 'ADMINISTRADOR'
  if (bruto === 'VENDEDOR') return 'VENDEDOR'
  if (bruto === 'CLIENTE') return 'CLIENTE'
  return 'CLIENTE'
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

    if (!sesion.nombre && typeof sesion.nombreCompleto === 'string' && sesion.nombreCompleto.trim()) {
      sesion.nombre = sesion.nombreCompleto.trim().split(/\s+/)[0]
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
  const rol = normalizarRol(usuario)
  const esAdmin = usuario?.tipoUsuario === 'Administrador' || rol === 'ADMINISTRADOR'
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