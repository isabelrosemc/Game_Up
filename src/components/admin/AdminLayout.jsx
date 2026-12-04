import { NavLink, Outlet, Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

import '../../styles/panel-admin.css'
import '../../styles/lista-admin.css'
import '../../styles/producto-usuario.css'

export default function AdminLayout() {
  const { usuario, rol, esAdmin, esVendedor, cerrarSesion, validandoSesion } = useAuth()
  const navegar = useNavigate()
  const { pathname } = useLocation()

  const salir = async () => {
    try {
      await cerrarSesion()
    } catch {
      window.alert('Sesión local cerrada, pero no se pudo contactar el logout del backend.')
    } finally {
      navegar('/login')
    }
  }

  if (validandoSesion) {
    return <main className="main-container"><p>Validando sesión...</p></main>
  }

  if (!esAdmin && !esVendedor) {
    return (
      <main className="main-container">
        <h1>Acceso restringido al panel de gestión</h1>
        {usuario ? (
          <>
            <p>Tu cuenta no tiene permisos para acceder al panel administrativo.</p>
            <Link to="/">Volver a la tienda</Link>
          </>
        ) : (
          <>
            <p>Inicia sesión con una cuenta autorizada para entrar al panel.</p>
            <Link to="/login">Iniciar sesión</Link>
          </>
        )}
      </main>
    )
  }

  // Bloquea rutas exclusivas de Administrador si entra un Vendedor por URL
  if (esVendedor && !esAdmin) {
    const rutasVendedor = pathname === '/admin/productos' ||
      pathname === '/admin/boletas' || /^\/admin\/boletas\/[1-9]\d*$/.test(pathname)
    if (!rutasVendedor) return <Navigate to="/admin/boletas" replace />
  }

  const etiquetaRol = rol || usuario?.tipoUsuario || 'ADMINISTRADOR'

  return (
    <div className="admin-layout" data-bs-theme="dark">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__marca">
          <Link
            to={esAdmin ? '/admin' : '/admin/boletas'}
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
            <li>
              <NavLink to="/admin/boletas">Boletas</NavLink>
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
          <button type="button" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="admin-contenido">
        <Outlet />
      </main>
    </div>
  )
}