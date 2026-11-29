import { NavLink, Outlet, Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

import '../../styles/panel-admin.css'
import '../../styles/lista-admin.css'
import '../../styles/producto-usuario.css'

export default function AdminLayout() {
  const { usuario, rol, esAdmin, esVendedor, cerrarSesion } = useAuth()
  const { pathname } = useLocation()

  if (!esAdmin && !esVendedor) {
    return (
      <main className="main-container">
        <h1>Acceso reservado a administradores</h1>
        <p>Inicia sesión con una cuenta autorizada para entrar al panel.</p>
        <Link to="/login">Iniciar sesión</Link>
      </main>
    )
  }

  // Bloquea rutas exclusivas de Administrador si entra un Vendedor por URL
  if (esVendedor && !esAdmin) {
    const rutaRestringida =
      pathname === '/admin' ||
      pathname.startsWith('/admin/usuarios') ||
      pathname.startsWith('/admin/productos/nuevo') ||
      pathname.startsWith('/admin/productos/editar')

    if (rutaRestringida) {
      return <Navigate to="/admin/productos" replace />
    }
  }

  const etiquetaRol = rol || usuario?.tipoUsuario || 'ADMINISTRADOR'

  return (
    <div className="admin-layout" data-bs-theme="dark">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__marca">
          <Link
            to={esAdmin ? '/admin' : '/admin/productos'}
            aria-label="Inicio del panel"
          >
            <img src="/img/img-index/logo1.png" alt="Level-Up Gamer" />
          </Link>
          {etiquetaRol && (
            <span className="admin-sidebar__rol">{etiquetaRol}</span>
          )}
        </div>

        <nav className="admin-nav" aria-label="Navegación de gestión">
          <ul>
            {esAdmin && (
              <li>
                <NavLink to="/admin" end>
                  Inicio
                </NavLink>
              </li>
            )}
            <li>
              <NavLink to="/admin/productos">Productos</NavLink>
            </li>
            {esAdmin && (
              <li>
                <NavLink to="/admin/usuarios">Usuarios</NavLink>
              </li>
            )}
          </ul>
        </nav>

        <div className="admin-sidebar__pie">
          <Link to="/">Volver a la tienda</Link>
          <Link to="/login" onClick={cerrarSesion}>
            Cerrar sesión
          </Link>
        </div>
      </aside>

      <main className="admin-contenido">
        <Outlet />
      </main>
    </div>
  )
}