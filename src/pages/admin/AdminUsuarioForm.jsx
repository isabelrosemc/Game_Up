import { useEffect, useState } from 'react'
import '../../styles/admin-usuario-form.css'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormField from '../../components/FormField'
import { mensajeErrorApi } from '../../utils/mensajeErrorApi'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import {
  listarUsuarios,
  obtenerUsuarioPorId,
  crearUsuario,
  actualizarUsuario,
} from '../../services/usuarioService'
import { COMUNAS_POR_REGION } from '../../data/regiones'
import {
  normalizarRun,
  calcularEdad,
  runValido,
} from '../../utils/validacionesUsuario'

const VALORES_INICIALES = {
  id: null,
  run: '',
  tipoUsuario: 'Cliente',
  nombre: '',
  apellidos: '',
  correo: '',
  contrasena: '',
  fechaNacimiento: '',
  region: '',
  comuna: '',
  direccion: '',
}


function aRolBackend(tipoUsuario) {
  const valor = String(tipoUsuario ?? '').trim().toUpperCase()
  if (valor === 'ADMINISTRADOR' || valor === 'ADMIN') return 'ADMINISTRADOR'
  if (valor === 'VENDEDOR') return 'VENDEDOR'
  return 'CLIENTE'
}

function aTipoFormulario(rol) {
  const valor = String(rol ?? '').trim().toUpperCase()
  if (valor === 'ADMINISTRADOR' || valor === 'ADMIN') return 'Administrador'
  if (valor === 'VENDEDOR') return 'Vendedor'
  return 'Cliente'
}

function normalizarRegionFormulario(regionRaw, regionesDisponibles) {
  const limpia = String(regionRaw ?? '').trim()
  if (!limpia) return ''
  if (regionesDisponibles.includes(limpia)) return limpia

  const minuscula = limpia.toLowerCase()
  if (minuscula === 'santiago' || minuscula === 'metropolitana') {
    const rm = regionesDisponibles.find((r) =>
      r.toLowerCase().includes('metropolitana')
    )
    if (rm) return rm
  }

  const coincidencia = regionesDisponibles.find(
    (r) => r.toLowerCase() === minuscula
  )
  return coincidencia ?? ''
}

export default function AdminUsuarioForm() {
  const { run } = useParams()
  const navigate = useNavigate()
  const editando = Boolean(run)

  const [formulario, setFormulario] = useState(VALORES_INICIALES)
  const [usuariosExistentes, setUsuariosExistentes] = useState([])
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [cargandoEdicion, setCargandoEdicion] = useState(editando)

  useEffect(() => {
    let activo = true
    const regionesDisponibles = Object.keys(COMUNAS_POR_REGION)

    listarUsuarios()
      .then((lista) => {
        if (activo) setUsuariosExistentes(lista)
      })
      .catch(() => {
        // La validación del backend cubrirá duplicados si falla la carga previa
      })

    if (!editando) return () => { activo = false }

    const paramDecodificado = decodeURIComponent(run)

    const cargarUsuarioEdicion = async () => {
      setCargandoEdicion(true)
      try {
        let usuario = null
        if (/^\d+$/.test(paramDecodificado)) {
          usuario = await obtenerUsuarioPorId(paramDecodificado)
        } else {
          const lista = await listarUsuarios()
          if (activo) setUsuariosExistentes(lista)
          usuario = lista.find(
            (item) => normalizarRun(item.run) === normalizarRun(paramDecodificado)
          )
        }

        if (!activo) return

        if (!usuario) {
          setErrorGeneral('No se encontró el usuario que quieres editar.')
          return
        }

        const regionNormalizada = normalizarRegionFormulario(
          usuario.region,
          regionesDisponibles
        )
        const comunasRegion = COMUNAS_POR_REGION[regionNormalizada] || []
        const comunaNormalizada = comunasRegion.includes(usuario.comuna)
          ? usuario.comuna
          : ''

        setFormulario({
          ...VALORES_INICIALES,
          ...usuario,
          id: usuario.id ?? null,
          run: usuario.run ?? '',
          tipoUsuario: aTipoFormulario(usuario.rol ?? usuario.tipoUsuario),
          correo: usuario.correo ?? usuario.email ?? '',
          region: regionNormalizada,
          comuna: comunaNormalizada,
          contrasena: '',
        })
      } catch (err) {
        if (activo) {
          setErrorGeneral(mensajeErrorApi(err, 'No se pudo cargar el usuario para editar.'))
        }
      } finally {
        if (activo) setCargandoEdicion(false)
      }
    }

    cargarUsuarioEdicion()

    return () => {
      activo = false
    }
  }, [editando, run])

  function manejarCambio(evento) {
    const { name, value } = evento.target

    setFormulario((actual) => ({
      ...actual,
      [name]: name === 'run' ? normalizarRun(value) : value,
      ...(name === 'region' ? { comuna: '' } : {}),
    }))

    setErrores((actuales) => ({
      ...actuales,
      [name]: '',
    }))
    setErrorGeneral('')
  }

  function validar() {
    const nuevosErrores = {}
    const runNormalizado = normalizarRun(formulario.run)
    const correo = formulario.correo.trim().toLowerCase()
    const regiones = Object.keys(COMUNAS_POR_REGION)

    if (!runValido(runNormalizado)) {
      nuevosErrores.run = 'Ingresa un RUN válido, incluido su dígito verificador.'
    }

    const duplicadoRun = usuariosExistentes.some((usuario) => {
      const mismoUsuario =
        formulario.id != null
          ? usuario.id === formulario.id
          : normalizarRun(usuario.run) === normalizarRun(run || '')
      return !mismoUsuario && normalizarRun(usuario.run) === runNormalizado
    })

    if (duplicadoRun) {
      nuevosErrores.run = 'Ya existe un usuario registrado con ese RUN.'
    }

    if (!formulario.nombre.trim() || formulario.nombre.trim().length > 50) {
      nuevosErrores.nombre =
        'El nombre es obligatorio y debe tener hasta 50 caracteres.'
    }

    if (
      !formulario.apellidos.trim() ||
      formulario.apellidos.trim().length > 100
    ) {
      nuevosErrores.apellidos =
        'Los apellidos son obligatorios y deben tener hasta 100 caracteres.'
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
      correo.length > 100
    ) {
      nuevosErrores.correo =
        'Ingresa una dirección de correo electrónico válida.'
    }

    const duplicadoCorreo = usuariosExistentes.some((usuario) => {
      const mismoUsuario =
        formulario.id != null
          ? usuario.id === formulario.id
          : normalizarRun(usuario.run) === normalizarRun(run || '')
      const correoExistente = (usuario.correo ?? usuario.email ?? '').toLowerCase()
      return !mismoUsuario && correoExistente === correo
    })

    if (duplicadoCorreo) {
      nuevosErrores.correo = 'Ya existe un usuario con ese correo.'
    }

    // El backend BCrypt exige 8 a 72 caracteres en la creación.
    // La edición de contraseñas no forma parte de PUT /api/usuarios/{id}.
    if (!editando && (formulario.contrasena.length < 8 || formulario.contrasena.length > 72)) {
      nuevosErrores.contrasena = 'La contraseña debe tener entre 8 y 72 caracteres.'
    }

    if (
      !formulario.fechaNacimiento ||
      calcularEdad(formulario.fechaNacimiento) < 18
    ) {
      nuevosErrores.fechaNacimiento = 'El usuario debe tener al menos 18 años.'
    }

    if (!regiones.includes(formulario.region)) {
      nuevosErrores.region = 'Selecciona una región.'
    }

    if (
      !formulario.comuna ||
      !COMUNAS_POR_REGION[formulario.region]?.includes(formulario.comuna)
    ) {
      nuevosErrores.comuna = 'Selecciona una comuna válida para la región.'
    }

    if (!formulario.direccion.trim() || formulario.direccion.trim().length > 300) {
      nuevosErrores.direccion =
        'La dirección es obligatoria y debe tener hasta 300 caracteres.'
    }

    setErrores(nuevosErrores)
    return Object.keys(nuevosErrores).length === 0
  }

  async function manejarEnvio(evento) {
    evento.preventDefault()
    if (guardando || cargandoEdicion || (editando && formulario.id == null)) return
    setErrorGeneral('')

    if (!validar()) return

    const runNormalizado = normalizarRun(formulario.run)
    const correoNormalizado = formulario.correo.trim().toLowerCase()
    const rolBackend = aRolBackend(formulario.tipoUsuario)

    const datosComunes = {
      nombre: formulario.nombre.trim(),
      apellidos: formulario.apellidos.trim(),
      correo: correoNormalizado,
      rol: rolBackend,
      fechaNacimiento: formulario.fechaNacimiento,
      region: formulario.region,
      comuna: formulario.comuna,
      direccion: formulario.direccion.trim(),
    }
    // POST requiere RUN y contraseña; PUT no admite cambiarlos.
    const payload = editando
      ? datosComunes
      : { ...datosComunes, run: runNormalizado, contrasena: formulario.contrasena }

    setGuardando(true)
    try {
      if (editando) {
        await actualizarUsuario(formulario.id, payload)
      } else {
        await crearUsuario(payload)
      }
      navigate('/admin/usuarios')
    } catch (err) {
      setErrorGeneral(mensajeErrorApi(err, 'No se pudo guardar el usuario en el servidor.'))
    } finally {
      setGuardando(false)
    }
  }

  const regiones = Object.keys(COMUNAS_POR_REGION)
  const comunas = COMUNAS_POR_REGION[formulario.region] || []

  if (cargandoEdicion) return <section className="admin-content"><p>Cargando usuario desde el servidor...</p></section>

  return (
    <section className="admin-content">
      <AdminPageHeader
        titulo={editando ? 'Editar usuario' : 'Nuevo usuario'}
        descripcion={
          editando
            ? 'Modifica los datos del usuario seleccionado.'
            : 'Completa los datos para registrar un usuario.'
        }
      />

      {errorGeneral && (
        <p className="alert alert-danger" role="alert">
          {errorGeneral}
        </p>
      )}

      <form className="admin-usuario-form" onSubmit={manejarEnvio} noValidate>
        <div className="row g-3">
          <div className="col-md-6">
            <FormField
              id="run"
              label="RUN"
              value={formulario.run}
              onChange={manejarCambio}
              maxLength={12}
              required
              error={errores.run}
              disabled={editando}
            />
          </div>

          <div className="col-md-6">
            <label className="form-label" htmlFor="tipoUsuario">
              Tipo de usuario
            </label>
            <select
              id="tipoUsuario"
              name="tipoUsuario"
              className="form-select"
              value={formulario.tipoUsuario}
              onChange={manejarCambio}
              required
            >
              <option value="Administrador">Administrador</option>
              <option value="Vendedor">Vendedor</option>
              <option value="Cliente">Cliente</option>
            </select>
          </div>

          <div className="col-md-6">
            <FormField
              id="nombre"
              label="Nombre"
              value={formulario.nombre}
              onChange={manejarCambio}
              maxLength={50}
              required
              error={errores.nombre}
            />
          </div>

          <div className="col-md-6">
            <FormField
              id="apellidos"
              label="Apellidos"
              value={formulario.apellidos}
              onChange={manejarCambio}
              maxLength={100}
              required
              error={errores.apellidos}
            />
          </div>

          <div className="col-md-6">
            <FormField
              id="correo"
              label="Correo electrónico"
              type="email"
              value={formulario.correo}
              onChange={manejarCambio}
              maxLength={100}
              required
              error={errores.correo}
            />
          </div>

          {!editando && (
            <div className="col-md-6">
              <FormField
                id="contrasena"
                label="Contraseña"
                type="password"
                value={formulario.contrasena}
                onChange={manejarCambio}
                minLength={8}
                maxLength={72}
                required
                error={errores.contrasena}
              />
            </div>
          )}
          <div className="col-md-6">
            <FormField
              id="fechaNacimiento"
              label="Fecha de nacimiento"
              type="date"
              value={formulario.fechaNacimiento}
              onChange={manejarCambio}
              required
              error={errores.fechaNacimiento}
            />
          </div>

          <div className="col-md-6">
            <label className="form-label" htmlFor="region">
              Región
            </label>
            <select
              id="region"
              name="region"
              className={`form-select ${errores.region ? 'is-invalid' : ''}`}
              value={formulario.region}
              onChange={manejarCambio}
              required
              aria-invalid={Boolean(errores.region)}
            >
              <option value="">Selecciona una región</option>
              {regiones.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
            {errores.region && (
              <div className="invalid-feedback">{errores.region}</div>
            )}
          </div>

          <div className="col-md-6">
            <label className="form-label" htmlFor="comuna">
              Comuna
            </label>
            <select
              id="comuna"
              name="comuna"
              className={`form-select ${errores.comuna ? 'is-invalid' : ''}`}
              value={formulario.comuna}
              onChange={manejarCambio}
              required
              disabled={!formulario.region}
              aria-invalid={Boolean(errores.comuna)}
            >
              <option value="">Selecciona una comuna</option>
              {comunas.map((comuna) => (
                <option key={comuna} value={comuna}>
                  {comuna}
                </option>
              ))}
            </select>
            {errores.comuna && (
              <div className="invalid-feedback">{errores.comuna}</div>
            )}
          </div>

          <div className="col-12">
            <FormField
              id="direccion"
              label="Dirección"
              as="textarea"
              rows={3}
              value={formulario.direccion}
              onChange={manejarCambio}
              maxLength={300}
              required
              error={errores.direccion}
            />
          </div>
        </div>

        <div className="d-flex gap-2 mt-4">
          <button type="submit" className="btn btn-primary" disabled={guardando || (editando && formulario.id == null)}>
            {guardando
              ? 'Guardando...'
              : editando
                ? 'Guardar cambios'
                : 'Crear usuario'}
          </button>

          <Link to="/admin/usuarios" className="btn btn-outline-secondary">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  )
}