import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { categorias as categoriasLocales } from '../../data/categorias'
import { obtenerProductos, guardarProductos } from '../../utils/productos'
import {
  listarCategorias,
  listarProductos,
  crearProducto,
  actualizarProducto,
} from '../../services/catalogoService'

const VACIO = {
  codigo: '',
  nombre: '',
  categoria: '',
  precio: '',
  stock: '',
  stockCritico: '',
  descuentoOferta: 0,
  rating: 5,
  imagen: '',
  descripcion: '',
}

export default function AdminProductoForm() {
  const { codigo } = useParams()
  const navegar = useNavigate()
  const editando = Boolean(codigo)

  const [productosBase, setProductosBase] = useState(() => obtenerProductos())
  const [categoriasApi, setCategoriasApi] = useState([])
  const [valores, setValores] = useState(() => {
    const prod = obtenerProductos().find((item) => item.codigo === codigo)
    if (!prod) return VACIO
    return {
      ...VACIO,
      ...prod,
      categoria:
        typeof prod.categoria === 'object'
          ? prod.categoria?.nombre || ''
          : prod.categoria || '',
    }
  })
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true

    listarProductos()
      .then((datosApi) => {
        if (!activo || !Array.isArray(datosApi) || datosApi.length === 0) return
        setProductosBase(datosApi)
        if (editando) {
          const encontrado = datosApi.find((item) => item.codigo === codigo)
          if (encontrado) {
            setValores((prev) => ({
              ...prev,
              ...encontrado,
              categoria:
                typeof encontrado.categoria === 'object'
                  ? encontrado.categoria?.nombre || ''
                  : encontrado.categoria || prev.categoria,
            }))
          }
        }
      })
      .catch(() => {})

    listarCategorias()
      .then((cats) => {
        if (!activo || !Array.isArray(cats)) return
        setCategoriasApi(cats)
      })
      .catch(() => {})

    return () => {
      activo = false
    }
  }, [codigo, editando])

  const listaCategorias = (() => {
    const nombresApi = categoriasApi
      .map((c) => (typeof c === 'string' ? c : c?.nombre))
      .filter(Boolean)
    return Array.from(new Set([...categoriasLocales, ...nombresApi]))
  })()

  function resolverCategoriaId(nombreCat) {
    const match = categoriasApi.find(
      (c) => typeof c === 'object' && c?.nombre === nombreCat
    )
    if (match?.id != null) return match.id
    const idx = listaCategorias.indexOf(nombreCat)
    return idx >= 0 ? idx + 1 : 1
  }

  const original = productosBase.find((producto) => producto.codigo === codigo)

  function cambiar(evento) {
    setValores({ ...valores, [evento.target.name]: evento.target.value })
    setError('')
  }

  function guardar(evento) {
    evento.preventDefault()
    const actuales = obtenerProductos()

    const nuevo = {
      ...valores,
      codigo: valores.codigo.trim().toUpperCase(),
      nombre: valores.nombre.trim(),
      descripcion: (valores.descripcion || '').trim(),
      precio: Number(valores.precio),
      stock: Number(valores.stock),
      stockCritico: Number(valores.stockCritico),
      rating: Number(valores.rating),
      descuentoOferta: Number(valores.descuentoOferta),
      imagen: (valores.imagen || '').trim(),
      categoriaId: resolverCategoriaId(valores.categoria),
    }

    if (!nuevo.codigo || !nuevo.nombre || !listaCategorias.includes(nuevo.categoria)) {
      setError('Completa código, nombre y categoría correctamente.')
      return
    }
    if (
      !Number.isFinite(nuevo.precio) ||
      nuevo.precio <= 0 ||
      !Number.isInteger(nuevo.stock) ||
      nuevo.stock < 0 ||
      !Number.isInteger(nuevo.stockCritico) ||
      nuevo.stockCritico < 0
    ) {
      setError('Precio debe ser mayor a cero y los stocks deben ser números enteros no negativos.')
      return
    }
    if (
      !Number.isInteger(nuevo.descuentoOferta) ||
      nuevo.descuentoOferta < 0 ||
      nuevo.descuentoOferta > 90
    ) {
      setError('La oferta debe ser un porcentaje entre 0 y 90. Usa 0 si no tiene oferta.')
      return
    }
    if (actuales.some((item) => item.codigo === nuevo.codigo && !editando)) {
      setError('Ya existe un producto con ese código.')
      return
    }

    const actualizados = editando
      ? actuales.map((item) => (item.codigo === codigo ? nuevo : item))
      : [...actuales, nuevo]

    guardarProductos(actualizados)
    setProductosBase(actualizados)

    if (editando) {
      actualizarProducto(codigo, nuevo).catch(() => {})
    } else {
      crearProducto(nuevo).catch(() => {})
    }

    navegar('/admin/productos')
  }

  if (editando && !original) {
    return (
      <p>
        Producto no encontrado. <Link to="/admin/productos">Volver</Link>
      </p>
    )
  }

  return (
    <section className="admin-content">
      <h1>{editando ? 'Editar producto' : 'Nuevo producto'}</h1>
      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      <form onSubmit={guardar} className="row g-3 mt-2">
        <div className="col-md-6">
          <label className="form-label" htmlFor="codigo">
            Código
          </label>
          <input
            className="form-control"
            id="codigo"
            name="codigo"
            value={valores.codigo}
            onChange={cambiar}
            maxLength={20}
            disabled={editando}
            required
          />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="nombre">
            Nombre
          </label>
          <input
            className="form-control"
            id="nombre"
            name="nombre"
            value={valores.nombre}
            onChange={cambiar}
            maxLength={100}
            required
          />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="categoria">
            Categoría
          </label>
          <select
            className="form-select"
            id="categoria"
            name="categoria"
            value={valores.categoria}
            onChange={cambiar}
            required
          >
            <option value="">Seleccione una categoría</option>
            {listaCategorias.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="precio">
            Precio (CLP)
          </label>
          <input
            className="form-control"
            type="number"
            min="1"
            id="precio"
            name="precio"
            value={valores.precio}
            onChange={cambiar}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="stock">
            Stock
          </label>
          <input
            className="form-control"
            type="number"
            min="0"
            step="1"
            id="stock"
            name="stock"
            value={valores.stock}
            onChange={cambiar}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="stockCritico">
            Stock crítico
          </label>
          <input
            className="form-control"
            type="number"
            min="0"
            step="1"
            id="stockCritico"
            name="stockCritico"
            value={valores.stockCritico}
            onChange={cambiar}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="descuentoOferta">
            Oferta (%)
          </label>
          <input
            className="form-control"
            type="number"
            min="0"
            max="90"
            step="1"
            id="descuentoOferta"
            name="descuentoOferta"
            value={valores.descuentoOferta ?? 0}
            onChange={cambiar}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="rating">
            Valoración
          </label>
          <select
            className="form-select"
            id="rating"
            name="rating"
            value={valores.rating}
            onChange={cambiar}
          >
            {[1, 2, 3, 4, 5].map((num) => (
              <option key={num} value={num}>
                {num} estrellas
              </option>
            ))}
          </select>
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="imagen">
            Ruta de imagen (opcional)
          </label>
          <input
            className="form-control"
            id="imagen"
            name="imagen"
            value={valores.imagen}
            onChange={cambiar}
            placeholder="/img/img-productos/ejemplo.jpg"
          />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="descripcion">
            Descripción
          </label>
          <textarea
            className="form-control"
            id="descripcion"
            name="descripcion"
            rows="3"
            value={valores.descripcion}
            onChange={cambiar}
          />
        </div>
        <div className="col-12 d-flex gap-2">
          <button className="btn btn-primary" type="submit">
            Guardar producto
          </button>
          <Link className="btn btn-outline-secondary" to="/admin/productos">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  )
}