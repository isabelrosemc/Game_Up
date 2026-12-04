import { createContext, useContext, useEffect, useState } from 'react'
import { refrescarToken, logoutUsuario } from '../services/authService'
import {
  leerSesion,
  guardarSesionDeAuth,
  limpiarSesionLocal,
  EVENTO_CAMBIO_SESION,
} from '../services/sessionStore'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Nunca habilitar vistas por roles usando solamente datos viejos de localStorage.
  const [usuario, setUsuario] = useState(null)
  const [validandoSesion, setValidandoSesion] = useState(() => Boolean(leerSesion()))

  useEffect(() => {
    let activo = true
    const sincronizar = () => {
      if (activo) setUsuario(leerSesion())
    }
    window.addEventListener(EVENTO_CAMBIO_SESION, sincronizar)

    // Si existía una sesión, el backend debe confirmarla mediante la cookie HttpOnly.
    if (leerSesion()) {
      refrescarToken()
        .then(() => { if (activo) sincronizar() })
        .catch(() => { if (activo) setUsuario(null) })
        .finally(() => { if (activo) setValidandoSesion(false) })
    }

    return () => {
      activo = false
      window.removeEventListener(EVENTO_CAMBIO_SESION, sincronizar)
    }
  }, [])

  const iniciarSesion = (respuestaAuth, recordar = true) => {
    const sesion = guardarSesionDeAuth(respuestaAuth, recordar)
    setUsuario(sesion)
    setValidandoSesion(false)
  }

  const cerrarSesion = async () => {
    try {
      await logoutUsuario()
    } finally {
      setUsuario(null)
      limpiarSesionLocal()
    }
  }

  const rol = usuario?.rol ?? null
  return (
    <AuthContext.Provider value={{
      usuario,
      token: usuario?.token ?? null,
      rol,
      esAdmin: rol === 'ADMINISTRADOR',
      esVendedor: rol === 'VENDEDOR',
      esCliente: rol === 'CLIENTE',
      validandoSesion,
      iniciarSesion,
      cerrarSesion,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return contexto
}
