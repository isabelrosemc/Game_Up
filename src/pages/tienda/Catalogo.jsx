import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../../components/ProductCard'
import CatalogToolbar from '../../components/CatalogToolbar'
import { listarProductos } from '../../services/catalogoService'
import { obtenerProductos } from '../../utils/productos'

export default function Catalogo() {
  const [busqueda, setBusqueda] = useState('')
  const [parametros, setParametros] = useSearchParams()
  const categoria = parametros.get('categoria') || ''

  const [productosBase, setProductosBase] = useState(() => obtenerProductos())
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let activo = true

    listarProductos()
      .then((datosApi) => {
        if (!activo || !Array.isArray(datosApi)) return
        setProductosBase(datosApi)
      })
      .catch(() => {
        // Si el backend no está levantado o aún falta CORS, conserva los datos locales
        if (!activo) return
        setProductosBase(obtenerProductos())
      })
      .finally(() => {
        if (activo) setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [])

  const productos = productosBase.filter((producto) => {
    const nombre = producto.nombre || ''
    const catProducto =
      typeof producto.categoria === 'string'
        ? producto.categoria
        : producto.categoria?.nombre || ''

    const coincideNombre = nombre.toLowerCase().includes(busqueda.trim().toLowerCase())
    const coincideCategoria = !categoria || catProducto === categoria
    return coincideNombre && coincideCategoria
  })

  return (
    <main className="main-container">
      <section aria-labelledby="titulo-catalogo">
        <span className="section-tag">TIENDA / CATÁLOGO</span>
        <h1 id="titulo-catalogo" className="main-section-title">Productos</h1>
        <CatalogToolbar
          busqueda={busqueda}
          categoria={categoria}
          onBusqueda={setBusqueda}
          onCategoria={(valor) => setParametros(valor ? { categoria: valor } : {})}
        />
        {cargando && productosBase.length === 0 ? (
          <p>Cargando productos...</p>
        ) : (
          <div className="catalog-grid">
            {productos.map((producto) => (
              <ProductCard key={producto.codigo || producto.id} producto={producto} />
            ))}
          </div>
        )}
        {productos.length === 0 && (
          <p>No se encontraron productos con estos filtros.</p>
        )}
      </section>
    </main>
  )
}