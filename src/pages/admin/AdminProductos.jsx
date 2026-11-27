import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  listarProductos,
  eliminarProducto as eliminarProductoApi,
} from '../../services/catalogoService'
import { obtenerProductos, guardarProductos, precioConOferta } from '../../utils/productos'
import { formatearPrecio } from '../../utils/formato'

export default function AdminProductos() {
  const [productos, setProductos] = useState(() => obtenerProductos())

  useEffect(() => {
    let activo = true

    listarProductos()
      .then((datosApi) => {
        if (!activo || !Array.isArray(datosApi) || datosApi.length === 0) return
        setProductos(datosApi)
        guardarProductos(datosApi)
      })
      .catch(() => {})

    return () => {
      activo = false
    }
  }, [])

  function eliminarProducto(producto) {
    const codigo = producto.codigo
    const idBackend = producto.id
    if (!window.confirm('¿Eliminar este producto?')) return

    const actualizados = productos.filter((item) => item.codigo !== codigo)
    guardarProductos(actualizados)
    setProductos(actualizados)

    eliminarProductoApi(idBackend ?? codigo).catch(() => {})
  }

  return (
    <>
      <header className="admin-topbar">
        <h1>Productos</h1>
        <Link to="/admin/productos/nuevo" className="boton boton-primario">+ Nuevo producto</Link>
      </header>
      <section className="lista-admin__contenedor">
        <table className="tabla-admin">
          <thead>
            <tr>
              <th>Imagen</th><th>Código</th><th>Nombre</th><th>Categoría</th>
              <th>Precio</th><th>Stock</th><th>Stock crítico</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((producto) => {
              const catTexto =
                typeof producto.categoria === 'object'
                  ? producto.categoria?.nombre || ''
                  : producto.categoria || ''

              return (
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
                  <td>{catTexto}</td>
                  <td>
                    {formatearPrecio(precioConOferta(producto))}
                    {Number(producto.descuentoOferta) > 0 && ` (-${producto.descuentoOferta}%)`}
                  </td>
                  <td>{producto.stock}</td>
                  <td>{producto.stockCritico}</td>
                  <td className="tabla-admin__acciones">
                    <Link className="boton" to={`/admin/productos/editar/${producto.codigo}`}>Editar</Link>
                    <button
                      type="button"
                      className="boton boton-peligro"
                      onClick={() => eliminarProducto(producto)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              )
            })}
            {productos.length === 0 && <tr><td colSpan="8">No hay productos registrados.</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  )
}