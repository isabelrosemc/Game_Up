import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  listarCategorias,
  obtenerProductoPorCodigo,
  crearProducto,
  actualizarProducto,
} from '../../services/catalogoService'
import { mensajeErrorApi } from '../../utils/mensajeErrorApi'

const VACIO = {
  codigo: '', nombre: '', categoriaId: '', precio: '', stock: '',
  stockCritico: '', descuentoOferta: 0, rating: 5, imagen: '', descripcion: '',
}

export default function AdminProductoForm() {
  const { codigo } = useParams()
  const navegar = useNavigate()
  const editando = Boolean(codigo)
  const [valores, setValores] = useState(VACIO)
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [errorCarga, setErrorCarga] = useState('')

  useEffect(() => {
    let activo = true
    async function cargarDatos() {
      setCargando(true)
      setErrorCarga('')
      try {
        const [lista, producto] = await Promise.all([
          listarCategorias(),
          editando ? obtenerProductoPorCodigo(codigo) : Promise.resolve(null),
        ])
        if (!activo) return
        const categoriasServidor = (Array.isArray(lista) ? lista : []).filter(
          (cat) => cat && Number.isInteger(Number(cat.id)) && Number(cat.id) > 0 && cat.nombre
        )
        setCategorias(categoriasServidor)
        if (categoriasServidor.length === 0) {
          setErrorCarga('No hay categorías disponibles en MariaDB. Crea una categoría antes de guardar productos.')
        }
        if (editando) {
          const idDesdeApi = producto?.categoriaId
          const desdeNombre = categoriasServidor.find(
            (cat) => cat.nombre === (producto?.categoriaNombre ?? producto?.categoria)
          )?.id
          // Nunca deducir el ID de la categoría por su posición en una lista local.
          setValores({
            ...VACIO,
            ...producto,
            categoriaId: String(idDesdeApi ?? desdeNombre ?? ''),
          })
        } else {
          setValores({ ...VACIO })
        }
      } catch (err) {
        if (activo) setErrorCarga(mensajeErrorApi(err, 'No se pudo cargar el formulario de producto.'))
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargarDatos()
    return () => { activo = false }
  }, [codigo, editando])

  function cambiar(evento) {
    const { name, value } = evento.target
    setValores((actual) => ({ ...actual, [name]: value }))
    setError('')
  }

  async function guardar(evento) {
    evento.preventDefault()
    if (guardando || cargando || errorCarga) return
    setError('')

    const nuevo = {
      codigo: (editando ? codigo : valores.codigo).trim().toUpperCase(),
      nombre: valores.nombre.trim(),
      descripcion: (valores.descripcion || '').trim(),
      precio: Number(valores.precio),
      stock: Number(valores.stock),
      stockCritico: Number(valores.stockCritico),
      descuentoOferta: Number(valores.descuentoOferta),
      rating: Number(valores.rating),
      imagen: (valores.imagen || '').trim(),
      categoriaId: Number(valores.categoriaId),
    }
    if (!nuevo.codigo || !nuevo.nombre || !valores.categoriaId ||
      !categorias.some((c) => Number(c.id) === nuevo.categoriaId)) {
      setError('Completa el código, nombre y selecciona una categoría existente.')
      return
    }
    if (!Number.isInteger(nuevo.precio) || nuevo.precio <= 0 ||
      valores.precio === '' || valores.stock === '' || valores.stockCritico === '' ||
      !Number.isInteger(nuevo.stock) || nuevo.stock < 0 ||
      !Number.isInteger(nuevo.stockCritico) || nuevo.stockCritico < 0) {
      setError('Precio debe ser un entero positivo; stock y stock crítico deben ser enteros no negativos.')
      return
    }
    if (!Number.isInteger(nuevo.descuentoOferta) || nuevo.descuentoOferta < 0 || nuevo.descuentoOferta > 90) {
      setError('La oferta debe estar entre 0 y 90 %.')
      return
    }
    if (!Number.isInteger(nuevo.rating) || nuevo.rating < 1 || nuevo.rating > 5) {
      setError('La valoración debe estar entre 1 y 5.')
      return
    }

    setGuardando(true)
    try {
      if (editando) await actualizarProducto(codigo, nuevo)
      else await crearProducto(nuevo)
      // Solo navegar cuando el servidor confirma POST/PUT.
      navegar('/admin/productos')
    } catch (err) {
      setError(mensajeErrorApi(err, 'No se pudo guardar el producto.'))
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <section className="admin-content"><p>Cargando datos desde el servidor...</p></section>
  if (errorCarga) return (
    <section className="admin-content">
      <p className="alert alert-danger" role="alert">{errorCarga}</p>
      <Link to="/admin/productos">Volver a productos</Link>
    </section>
  )

  return (
    <section className="admin-content">
      <h1>{editando ? 'Editar producto' : 'Nuevo producto'}</h1>
      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      <form onSubmit={guardar} className="row g-3 mt-2">
        <div className="col-md-6">
          <label className="form-label" htmlFor="codigo">Código</label>
          <input className="form-control" id="codigo" name="codigo"
            value={valores.codigo} onChange={cambiar} maxLength={20} disabled={editando || guardando} required />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="nombre">Nombre</label>
          <input className="form-control" id="nombre" name="nombre"
            value={valores.nombre} onChange={cambiar} maxLength={100} disabled={guardando} required />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="categoria">Categoría</label>
          <select className="form-select" id="categoria" name="categoriaId"
            value={valores.categoriaId} onChange={cambiar} disabled={guardando} required>
            <option value="">Seleccione una categoría</option>
            {categorias.map((cat) => <option key={cat.id} value={String(cat.id)}>{cat.nombre}</option>)}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="precio">Precio (CLP)</label>
          <input className="form-control" type="number" step="1" min="1" id="precio" name="precio"
            value={valores.precio} onChange={cambiar} disabled={guardando} required />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="stock">Stock</label>
          <input className="form-control" type="number" min="0" step="1" id="stock" name="stock"
            value={valores.stock} onChange={cambiar} disabled={guardando} required />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="stockCritico">Stock crítico</label>
          <input className="form-control" type="number" min="0" step="1" id="stockCritico" name="stockCritico"
            value={valores.stockCritico} onChange={cambiar} disabled={guardando} required />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="descuentoOferta">Oferta (%)</label>
          <input className="form-control" type="number" min="0" max="90" step="1" id="descuentoOferta" name="descuentoOferta"
            value={valores.descuentoOferta} onChange={cambiar} disabled={guardando} required />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="rating">Valoración</label>
          <select className="form-select" id="rating" name="rating" value={valores.rating} onChange={cambiar} disabled={guardando}>
            {[1, 2, 3, 4, 5].map((num) => <option key={num} value={num}>{num} estrellas</option>)}
          </select>
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="imagen">Ruta de imagen (opcional)</label>
          <input className="form-control" id="imagen" name="imagen" value={valores.imagen}
            onChange={cambiar} disabled={guardando} placeholder="/img/img-productos/ejemplo.jpg" />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="descripcion">Descripción</label>
          <textarea className="form-control" id="descripcion" name="descripcion" rows="3"
            value={valores.descripcion} onChange={cambiar} disabled={guardando} />
        </div>
        <div className="col-12 d-flex gap-2">
          <button className="btn btn-primary" type="submit" disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar producto'}
          </button>
          <Link className="btn btn-outline-secondary" to="/admin/productos">Cancelar</Link>
        </div>
      </form>
    </section>
  )
}
