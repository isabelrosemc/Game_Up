import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../../components/ProductCard'
import { listarProductos } from '../../services/catalogoService'
import { obtenerProductos, precioConOferta } from '../../utils/productos'
import { useCarrito } from '../../context/CarritoContext'
import { formatearPrecio } from '../../utils/formato'

const MAX_CANTIDAD = 5

export default function DetalleProducto() {
  // Cambiar de producto remonta la selección y reinicia la cantidad a una unidad.
  const { codigo } = useParams()
  return <DetalleProductoContenido key={codigo} codigo={codigo} />
}

function DetalleProductoContenido({ codigo }) {
  const { agregar } = useCarrito()
  const [cantidad, setCantidad] = useState(1)
  const [todos, setTodos] = useState(() => obtenerProductos())

  useEffect(() => {
    let activo = true

    listarProductos()
      .then((datosApi) => {
        if (!activo || !Array.isArray(datosApi) || datosApi.length === 0) return
        setTodos(datosApi)
      })
      .catch(() => {
        // Si el backend no responde o falta CORS, mantiene el respaldo local
      })

    return () => {
      activo = false
    }
  }, [])

  const producto = todos.find((item) => item.codigo === codigo)
  const otros = todos.filter((item) => item.codigo !== codigo)
  const relacionados = [
    ...otros.filter((item) => producto && item.categoria === producto.categoria),
    ...otros.filter((item) => !producto || item.categoria !== producto.categoria),
  ].slice(0, 5)

  if (!producto) {
    return (
      <main className="main-container">
        <span className="section-tag">ERROR 404</span>
        <h1 className="main-section-title">Producto no encontrado</h1>
        <p style={{ color: 'var(--color-texto-secundario)', marginBottom: '1.5rem' }}>
          No existe ningún producto con el código {codigo}.
        </p>
        <Link to="/productos" className="btn-add">Volver al catálogo</Link>
      </main>
    )
  }

  const stockNum = Number(producto.stock) || 0
  const categoriaTexto =
    typeof producto.categoria === 'object'
      ? producto.categoria?.nombre || ''
      : producto.categoria || ''

  // Opciones del selector: de 1 hasta el stock disponible (máximo 5)
  const opcionesCantidad = Array.from(
    { length: Math.min(stockNum, MAX_CANTIDAD) },
    (_, indice) => indice + 1,
  )

  return (
    <main className="main-container">
      <nav className="breadcrumb" aria-label="Ruta de navegación">
        <Link to="/">Home</Link>
        <span className="breadcrumb-separador">&gt;</span>
        <Link to="/productos">{categoriaTexto}</Link>
        <span className="breadcrumb-separador">&gt;</span>
        <span className="breadcrumb-actual">{producto.nombre}</span>
      </nav>

      <section className="detalle-producto">
        <div className="detalle-producto__galeria">
          {producto.imagen ? (
            <img className="img-box img-xxxl" src={producto.imagen} alt={producto.nombre} />
          ) : (
            <div className="img-box img-placeholder detalle-producto__imagen-principal">Sin imagen</div>
          )}
        </div>

        <div className="detalle-producto__info">
          <span className="section-tag">{categoriaTexto.toUpperCase()} / {producto.codigo}</span>
          <div className="detalle-producto__encabezado">
            <h1 className="detalle-producto__titulo">{producto.nombre}</h1>
            <div>
              {Number(producto.descuentoOferta) > 0 && (
                <>
                  <span className="etiqueta-oferta">-{producto.descuentoOferta}% OFERTA</span>
                  <span className="precio-anterior">{formatearPrecio(producto.precio)}</span>
                </>
              )}
              <span className="detalle-producto__precio">{formatearPrecio(precioConOferta(producto))}</span>
            </div>
          </div>

          {producto.descripcion && (
            <p className="detalle-producto__descripcion">{producto.descripcion}</p>
          )}

          <p className={stockNum > 0 ? 'product-stock' : 'product-stock sin-stock'}>
            {stockNum > 0 ? `Stock disponible: ${stockNum}` : 'Sin stock'}
          </p>

          <div className="detalle-producto__cantidad">
            <label htmlFor="cantidad">Cantidad</label>
            <select
              id="cantidad"
              name="cantidad"
              value={cantidad}
              onChange={(evento) => setCantidad(Number(evento.target.value))}
              disabled={stockNum === 0}
            >
              {opcionesCantidad.map((numero) => (
                <option key={numero} value={numero}>{numero}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-add detalle-producto__boton-agregar"
            disabled={stockNum === 0}
            onClick={() => agregar(producto, cantidad)}
          >
            {stockNum > 0 ? 'Añadir al carrito' : 'Sin stock'}
          </button>
        </div>
      </section>

      <section className="relacionados">
        <h2 className="relacionados__titulo">Productos relacionados</h2>
        <div className="relacionados__grid">
          {relacionados.map((relacionado) => (
            <ProductCard key={relacionado.codigo} producto={relacionado} />
          ))}
        </div>
      </section>
    </main>
  )
}