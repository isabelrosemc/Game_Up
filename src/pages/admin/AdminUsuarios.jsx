import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import { mensajeErrorApi } from '../../utils/mensajeErrorApi'
import {
  listarUsuarios,
  eliminarUsuario as eliminarUsuarioApi,
} from '../../services/usuarioService'

function formatearEtiquetaRol(rol) {
  const limpio = String(rol ?? '').trim().toUpperCase()
  if (limpio === 'ADMINISTRADOR' || limpio === 'ADMIN') return 'Administrador'
  if (limpio === 'VENDEDOR') return 'Vendedor'
  if (limpio === 'CLIENTE') return 'Cliente'
  return rol || 'Cliente'
}

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [tipoFiltro, setTipoFiltro] = useState('Todos')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [eliminando, setEliminando] = useState(null)

  useEffect(() => {
    let activo = true

    setCargando(true)
    setError('')

    listarUsuarios()
      .then((lista) => {
        if (!activo) return
        setUsuarios(lista)
      })
      .catch((err) => {
        if (!activo) return
        setError(mensajeErrorApi(err, 'No se pudieron cargar los usuarios desde el servidor.'))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [])

  async function eliminarUsuario(usuario) {
    if (eliminando != null) return
    const confirmar = window.confirm(
      '¿Estás segura de que deseas eliminar este usuario?'
    )
    if (!confirmar) return

    setError('')
    const identificador = usuario.id
    if (identificador == null) {
      setError('El usuario no tiene un ID válido para eliminarlo.')
      return
    }
    setEliminando(identificador)
    try {
      await eliminarUsuarioApi(identificador)
      setUsuarios((prev) =>
        prev.filter(
          (item) =>
            (usuario.id != null ? item.id !== usuario.id : item.run !== usuario.run)
        )
      )
    } catch (err) {
      setError(mensajeErrorApi(err, 'No se pudo eliminar el usuario.'))
    } finally {
      setEliminando(null)
    }
  }

  const usuariosFiltrados = usuarios.filter((usuario) => {
    const texto = busqueda.trim().toLowerCase()
    const correoUsuario = usuario.correo ?? usuario.email ?? ''
    const rolEtiqueta = formatearEtiquetaRol(usuario.rol ?? usuario.tipoUsuario)

    const coincideBusqueda = [
      usuario.run,
      usuario.nombre,
      usuario.apellidos,
      correoUsuario,
    ].some((dato) => String(dato ?? '').toLowerCase().includes(texto))

    const coincideTipo =
      tipoFiltro === 'Todos' ||
      rolEtiqueta.toLowerCase() === tipoFiltro.toLowerCase()

    return coincideBusqueda && coincideTipo
  })

  return (
    <section className="admin-content">
      <AdminPageHeader
        titulo="Usuarios"
        descripcion="Administra los usuarios de Level-Up Gamer."
        textoBoton="+ Nuevo usuario"
        rutaBoton="/admin/usuarios/nuevo"
      />

      {error && (
        <p className="alert alert-danger" role="alert">
          {error}
        </p>
      )}

      <div className="admin-toolbar">
        <input
          type="search"
          className="form-control"
          placeholder="Buscar por RUN, nombre o correo..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar usuarios"
        />

        <select
          className="form-select"
          value={tipoFiltro}
          onChange={(e) => setTipoFiltro(e.target.value)}
          aria-label="Filtrar por tipo de usuario"
        >
          <option value="Todos">Todos los tipos</option>
          <option value="Administrador">Administrador</option>
          <option value="Vendedor">Vendedor</option>
          <option value="Cliente">Cliente</option>
        </select>
      </div>

      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>RUN</th>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Tipo</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="5" className="text-center">
                  Cargando usuarios...
                </td>
              </tr>
            ) : usuariosFiltrados.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center">
                  No se encontraron usuarios.
                </td>
              </tr>
            ) : (
              usuariosFiltrados.map((usuario) => {
                const claveFila = usuario.id ?? usuario.run
                const correoUsuario = usuario.correo ?? usuario.email ?? ''
                const rolEtiqueta = formatearEtiquetaRol(
                  usuario.rol ?? usuario.tipoUsuario
                )
                const rutaEditar = `/admin/usuarios/editar/${encodeURIComponent(
                  usuario.id
                )}`

                return (
                  <tr key={claveFila}>
                    <td>{usuario.run}</td>
                    <td>
                      {usuario.nombre} {usuario.apellidos}
                    </td>
                    <td>{correoUsuario}</td>
                    <td>{rolEtiqueta}</td>
                    <td>
                      <div className="d-flex gap-2">
                        <Link
                          to={rutaEditar}
                          className="btn btn-sm btn-outline-primary"
                        >
                          Editar
                        </Link>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => eliminarUsuario(usuario)}
                          disabled={eliminando != null}
                        >
                          {eliminando === usuario.id ? 'Eliminando...' : 'Eliminar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-muted">Usuarios registrados: {usuarios.length}</p>
    </section>
  )
}