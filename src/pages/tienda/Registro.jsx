import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import FormField from '../../components/FormField'
import { useAuth } from '../../context/AuthContext'
import RegionComuna from '../../components/RegionComuna'
import Aviso from '../../components/Aviso'
import { registrarUsuario } from '../../services/authService'
import { normalizarRun, calcularEdad, runValido } from '../../utils/validacionesUsuario'
import { COMUNAS_POR_REGION } from '../../data/regiones'

const VALORES_INICIALES = {
  run: '',
  nombre: '',
  apellidos: '',
  correo: '',
  contrasena: '',
  fechaNacimiento: '',
  region: '',
  comuna: '',
  direccion: '',
}

export default function Registro() {
  const { usuario, esAdmin, esVendedor, validandoSesion } = useAuth()
  const [valores, setValores] = useState(VALORES_INICIALES)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cambiarCampo = (campo, valor) => {
    setValores((previos) => ({ ...previos, [campo]: valor }))
  }
  const manejarCambio = (evento) => {
    cambiarCampo(evento.target.name, evento.target.value)
    setError('')
  }

  const manejarEnvio = async (evento) => {
    evento.preventDefault()
    if (enviando) return

    const run = normalizarRun(valores.run)
    const correo = valores.correo.trim().toLowerCase()

    if (!runValido(run)) {
      setError('Ingresa un RUN válido, incluido su dígito verificador.')
      return
    }
    if (calcularEdad(valores.fechaNacimiento) < 18) {
      setError('Debes tener al menos 18 años para registrarte.')
      return
    }
    if (valores.contrasena.length < 8 || valores.contrasena.length > 72) {
      setError('La contraseña debe tener entre 8 y 72 caracteres.')
      return
    }
    if (!COMUNAS_POR_REGION[valores.region]?.includes(valores.comuna)) {
      setError('Selecciona una región y una comuna válidas.')
      return
    }

    setEnviando(true)
    setError('')
    setMensaje('')

    try {
      await registrarUsuario({
        run,
        nombre: valores.nombre.trim(),
        apellidos: valores.apellidos.trim(),
        correo,
        contrasena: valores.contrasena,
        fechaNacimiento: valores.fechaNacimiento,
        region: valores.region,
        comuna: valores.comuna,
        direccion: valores.direccion.trim(),
      })
      setValores(VALORES_INICIALES)
      setMensaje('Cuenta creada con éxito')
      setError('')
    } catch (err) {
      const status = err?.response?.status
      if (!err?.response && !status) {
        setError('No se pudo conectar al servidor. Revisa que Spring Boot esté encendido.')
      } else if (status === 409) {
        setError(err?.response?.data?.detail || 'El correo o RUN ya está registrado.')
      } else {
        setError(err?.response?.data?.detail || err?.message || 'No se pudo crear la cuenta.')
      }
    } finally {
      setEnviando(false)
    }
  }

  // Una persona autenticada debe cerrar sesión antes de crear otra cuenta.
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
        <span className="auth-tag">[ LEVEL-UP GAMER · REGISTRO ]</span>
        <h1>Crear cuenta</h1>
        <p>Regístrate para realizar compras y acceder a nuestros productos.</p>
      </div>

      <form className="form-card" onSubmit={manejarEnvio}>
        {error && <p role="alert" className="error-message">{error}</p>}
        <FormField
          id="run"
          label="RUN"
          obligatorio
          ayuda="RUN chileno válido; puedes escribirlo con o sin puntos y guion."
          type="text"
          placeholder="19011022K"
          minLength={7}
          maxLength={12}
          value={valores.run}
          onChange={manejarCambio}
        />
        <FormField
          id="nombre"
          label="Nombre"
          obligatorio
          type="text"
          placeholder="Ingresa tu nombre"
          maxLength={50}
          value={valores.nombre}
          onChange={manejarCambio}
        />
        <FormField
          id="apellidos"
          label="Apellidos"
          obligatorio
          type="text"
          placeholder="Ingresa tus apellidos"
          maxLength={100}
          value={valores.apellidos}
          onChange={manejarCambio}
        />
        <FormField
          id="correo"
          label="Correo electrónico"
          obligatorio
          ayuda="Usa un correo válido. Los dominios Duoc habilitan el descuento institucional."
          type="email"
          placeholder="correo@duoc.cl"
          maxLength={100}
          value={valores.correo}
          onChange={manejarCambio}
        />
        <FormField
          id="contrasena"
          label="Contraseña"
          obligatorio
          ayuda="Entre 8 y 72 caracteres."
          type="password"
          placeholder="Crea una contraseña"
          minLength={8}
          maxLength={72}
          value={valores.contrasena}
          onChange={manejarCambio}
        />
        <FormField
          id="fechaNacimiento"
          label="Fecha de nacimiento"
          obligatorio
          ayuda="Debes ser mayor de 18 años."
          type="date"
          value={valores.fechaNacimiento}
          onChange={manejarCambio}
        />

        <RegionComuna region={valores.region} comuna={valores.comuna} onChange={cambiarCampo} />

        <FormField
          id="direccion"
          label="Dirección"
          obligatorio
          type="text"
          placeholder="Ingresa tu dirección"
          maxLength={300}
          value={valores.direccion}
          onChange={manejarCambio}
        />

        <button type="submit" className="btn-form-primary" disabled={enviando}>
          {enviando ? 'Registrando...' : 'Registrarse'}
        </button>

        <hr className="form-divider" />

        <p className="form-footer-text">
          ¿Ya tienes una cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </form>

      <Aviso mensaje={mensaje} onCerrar={() => setMensaje('')} />
    </main>
  )
}