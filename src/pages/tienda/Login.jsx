import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { loginUsuario } from '../../services/authService'

export default function Login() {
  const navegar = useNavigate()
  const { iniciarSesion, usuario, esAdmin, esVendedor, validandoSesion } = useAuth()

  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [recordar, setRecordar] = useState(true)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const manejarEnvio = async (evento) => {
    evento.preventDefault()
    if (enviando) return

    setEnviando(true)
    setError('')

    try {
      const respuesta = await loginUsuario({ correo, contrasena: clave })
      iniciarSesion(respuesta, recordar)
      navegar('/')
    } catch (err) {
      const status = err?.response?.status
      if (status === 401 || status === 403) {
        setError('Correo o contraseña incorrectos.')
      } else if (!err?.response && !err?.message?.includes('backend')) {
        setError('No se pudo conectar al servidor. Revisa que Spring Boot esté encendido.')
      } else {
        setError(err?.response?.data?.detail || err?.message || 'No se pudo iniciar sesión.')
      }
    } finally {
      setEnviando(false)
    }
  }

  // Evitar mostrar el formulario cuando la sesión ya está confirmada.
  // Esperamos al refresh para no redirigir usando información antigua.
  if (validandoSesion) {
    return <main className="auth-section"><p>Validando sesión...</p></main>
  }

  if (usuario) {
    const destino = esAdmin ? '/admin' : esVendedor ? '/admin/productos' : '/'
    return <Navigate to={destino} replace />
  }

  return (
    <main className="auth-section">
      <div className="auth-header">
        <span className="auth-tag">[ LEVEL-UP GAMER · AUTENTICACIÓN ]</span>
        <h1>INICIAR SESIÓN</h1>
        <p>Ingresa con tus credenciales para acceder a tu cuenta gamer.</p>
      </div>

      <form className="form-card" onSubmit={manejarEnvio}>
        <div className="form-group">
          <label htmlFor="email">Correo Electrónico</label>
          <div className="input-with-icon">
            <input
              type="email"
              id="email"
              name="email"
              placeholder="tucorreo@duoc.cl"
              required
              value={correo}
              onChange={(evento) => {
                setCorreo(evento.target.value)
                setError('')
              }}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="password">Contraseña</label>
          <div className="input-with-icon">
            <input
              type={verClave ? 'text' : 'password'}
              id="password"
              name="password"
              placeholder="••••••••••••"
              required
              value={clave}
              onChange={(evento) => {
                setClave(evento.target.value)
                setError('')
              }}
            />
            <button
              type="button"
              className="input-toggle-visibility"
              aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onClick={() => setVerClave(!verClave)}
            >
              {verClave ? '🙈' : '👁'}
            </button>
          </div>
        </div>

        <div className="form-checkbox-row">
          <input
            type="checkbox"
            id="recordar"
            name="recordar"
            checked={recordar}
            onChange={(evento) => setRecordar(evento.target.checked)}
          />
          <label htmlFor="recordar">Recordar mi sesión en este dispositivo</label>
        </div>

        {error && (
          <div className="form-group">
            <span className="error-message" role="alert">{error}</span>
          </div>
        )}

        <button type="submit" className="btn-form-primary" disabled={enviando}>
          {enviando ? 'Ingresando...' : 'Iniciar sesión →'}
        </button>

        <hr className="form-divider" />

        <p className="form-footer-text">
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
      </form>
    </main>
  )
}