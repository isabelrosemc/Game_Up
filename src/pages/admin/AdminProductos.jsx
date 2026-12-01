import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { listarProductos, eliminarProducto } from '../../services/catalogoService'
import { precioConOferta } from '../../utils/productos'
import { formatearPrecio } from '../../utils/formato'
import { mensajeErrorApi } from '../../utils/mensajeErrorApi'

export default function AdminProductos() {
  const { esAdmin } = useAuth()
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [eliminando, setEliminando] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    listarProductos()
      .then((lista) => { if (activo) setProductos(lista) })
      .catch((err) => {
        if (activo) setError(mensajeErrorApi(err, 'No se pudieron cargar los productos.'))
      })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [])

  async function confirmarEliminacion(producto) {
    if (!esAdmin || eliminando) return
    if (!window.confirm(`¿Eliminar el producto ${producto.nombre} (${producto.codigo})?`)) return

    setError('')
    setEliminando(producto.codigo)
    try {
      // No se elimina de la interfaz hasta que Spring Boot confirme el DELETE.
      await eliminarProducto(producto.codigo)
      setProductos((actuales) => actuales.filter((p) => p.codigo !== producto.codigo))
    } catch (err) {
      setError(mensajeErrorApi(err, 'No se pudo eliminar el producto.'))
    } finally {
      setEliminando(null)
    }
  }

  return (
    <>
      <header className="admin-topbar">
        <h1>Productos</h1>
        {esAdmin && (
          <Link to="/admin/productos/nuevo" className="boton boton-primario">
            + Nuevo producto
          </Link>
        )}
      </header>

      {error && <p role="alert" className="alert alert-danger">{error}</p>}

      <section className="lista-admin__contenedor">
        <table className="tabla-admin">
          <thead><tr>
            <th>Imagen</th><th>Código</th><th>Nombre</th><th>Categoría</th>
            <th>Precio</th><th>Stock</th><th>Stock crítico</th>
            {esAdmin && <th>Acciones</th>}
          </tr></thead>
          <tbody>
            {cargando ? (
              <tr><td colSpan={esAdmin ? 8 : 7}>Cargando productos desde el servidor...</td></tr>
            ) : (
              <>
                {productos.map((producto) => (
                  <tr key={producto.codigo || producto.id}>
                    <td>
                      {producto.imagen ? (
                        <img src={producto.imagen} alt={producto.nombre} className="tabla-admin__imagen" />
                      ) : (
                        <span className="tabla-admin__imagen">Sin img</span>
                      )}
                    </td>
                    <td>{producto.codigo}</td>
                    <td>{producto.nombre}</td>
                    <td>{producto.categoriaNombre || producto.categoria || 'Sin categoría'}</td>
                    <td>
                      {formatearPrecio(precioConOferta(producto))}
                      {Number(producto.descuentoOferta) > 0 && ` (-${producto.descuentoOferta}%)`}
                    </td>
                    <td>{producto.stock}</td>
                    <td>{producto.stockCritico}</td>
                    {esAdmin && (
                      <td className="tabla-admin__acciones">
                        <Link className="boton" to={`/admin/productos/editar/${encodeURIComponent(producto.codigo)}`}>Editar</Link>
                        <button
                          type="button"
                          className="boton boton-peligro"
                          disabled={Boolean(eliminando)}
                          onClick={() => confirmarEliminacion(producto)}
                        >
                          {eliminando === producto.codigo ? 'Eliminando...' : 'Eliminar'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {productos.length === 0 && (
                  <tr><td colSpan={esAdmin ? 8 : 7}>No hay productos registrados en el servidor.</td></tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </section>
    </>
  )
}
