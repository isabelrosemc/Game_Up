import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { loginUsuario } from '../../services/authService'
import { obtenerUsuarios } from '../../utils/usuarios'

export default function Login() {
  const navegar = useNavigate()
  const { iniciarSesion } = useAuth()

  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [recordar, setRecordar] = useState(true)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const autenticar = async (correoIngresado, claveIngresada) => {
    try {
      const respuesta = await loginUsuario({
        correo: correoIngresado,
        contrasena: claveIngresada,
      })

      if (
        respuesta &&
        (respuesta.token ||
          respuesta.accessToken ||
          respuesta.jwt ||
          respuesta.usuario ||
          respuesta.correo)
      ) {
        return respuesta
      }
      return null
    } catch (err) {
      const status = err?.response?.status
      const mensajeBackend =
        err?.response?.data?.error ??
        err?.response?.data?.message ??
        ''

      if (status === 400 || status === 401 || status === 403) {
        throw new Error(mensajeBackend || 'Correo o contraseña incorrectos.')
      }

      if (!err?.response) {
        const usuarios = obtenerUsuarios()
        return (
          usuarios.find(
            (u) =>
              u.correo?.toLowerCase() === correoIngresado &&
              u.contrasena === claveIngresada
          ) ?? null
        )
      }

      throw new Error(mensajeBackend || 'No se pudo iniciar sesión.')
    }
  }

  const manejarEnvio = async (evento) => {
    evento.preventDefault()
    if (enviando) return

    setEnviando(true)
    setError('')

    try {
      const usuario = await autenticar(correo.trim().toLowerCase(), clave)
      if (!usuario) {
        setError('Correo o contraseña incorrectos.')
        return
      }
      iniciarSesion(usuario, recordar)
      navegar('/')
    } catch (err) {
      setError(err?.message || 'Correo o contraseña incorrectos.')
    } finally {
      setEnviando(false)
    }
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