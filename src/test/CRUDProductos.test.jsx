import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AdminProductos from '../pages/admin/AdminProductos'
import AdminProductoForm from '../pages/admin/AdminProductoForm'
import * as catalogo from '../services/catalogoService'

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ esAdmin: true }),
}))
vi.mock('../services/catalogoService', () => ({
  listarProductos: vi.fn(), listarCategorias: vi.fn(), obtenerProductoPorCodigo: vi.fn(),
  crearProducto: vi.fn(), actualizarProducto: vi.fn(), eliminarProducto: vi.fn(),
}))

const categoriaApi = [{ id: 77, nombre: 'Accesorios' }]
const productoBase = {
  codigo: 'TP009', nombre: 'Teclado de prueba', categoria: 'Accesorios', categoriaId: 77,
  precio: 32000, stock: 8, stockCritico: 2, descuentoOferta: 0, rating: 5, imagen: '', descripcion: '',
}

function montar(ruta = '/admin/productos/nuevo') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/productos" element={<AdminProductos />} />
        <Route path="/admin/productos/nuevo" element={<AdminProductoForm />} />
        <Route path="/admin/productos/editar/:codigo" element={<AdminProductoForm />} />
      </Routes>
    </MemoryRouter>
  )
}

function completarProducto() {
  fireEvent.change(screen.getByLabelText('Código'), { target: { value: 'TP009' } })
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Teclado de prueba' } })
  fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: '77' } })
  fireEvent.change(screen.getByLabelText('Precio (CLP)'), { target: { value: '32000' } })
  fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '8' } })
  fireEvent.change(screen.getByLabelText('Stock crítico'), { target: { value: '2' } })
}

describe('CRUD administrativo real de productos', () => {
  let productosApi
  beforeEach(() => {
    vi.resetAllMocks()
    productosApi = []
    catalogo.listarCategorias.mockResolvedValue(categoriaApi)
    catalogo.listarProductos.mockImplementation(async () => [...productosApi])
    catalogo.obtenerProductoPorCodigo.mockImplementation(async (codigo) => productosApi.find((p) => p.codigo === codigo))
    catalogo.crearProducto.mockImplementation(async (datos) => {
      productosApi.push({ ...datos, categoria: 'Accesorios' })
      return productosApi.at(-1)
    })
    catalogo.actualizarProducto.mockImplementation(async (codigo, datos) => {
      productosApi = productosApi.map((p) => p.codigo === codigo ? { ...p, ...datos, categoria: 'Accesorios' } : p)
      return productosApi.find((p) => p.codigo === codigo)
    })
    catalogo.eliminarProducto.mockImplementation(async (codigo) => {
      productosApi = productosApi.filter((p) => p.codigo !== codigo)
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })
  afterEach(() => vi.restoreAllMocks())

  it('crea, edita y elimina solo cuando la API confirma cada operación', async () => {
    montar()
    await screen.findByLabelText('Categoría')
    await waitFor(() => expect(screen.getByRole('option', { name: 'Accesorios' })).toBeInTheDocument())
    completarProducto()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
    await waitFor(() => expect(catalogo.crearProducto).toHaveBeenCalledWith(expect.objectContaining({
      codigo: 'TP009', precio: 32000, stock: 8, categoriaId: 77,
    })))
    expect(await screen.findByText('TP009')).toBeInTheDocument()

    const fila = screen.getByText('TP009').closest('tr')
    fireEvent.click(within(fila).getByRole('link', { name: 'Editar' }))
    expect(await screen.findByDisplayValue('32000')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Precio (CLP)'), { target: { value: '28000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
    await waitFor(() => expect(catalogo.actualizarProducto).toHaveBeenCalledWith(
      'TP009', expect.objectContaining({ precio: 28000, categoriaId: 77 })
    ))
    expect(await screen.findByText('TP009')).toBeInTheDocument()

    const filaEditada = screen.getByText('TP009').closest('tr')
    fireEvent.click(within(filaEditada).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(catalogo.eliminarProducto).toHaveBeenCalledWith('TP009'))
    await waitFor(() => expect(screen.queryByText('TP009')).not.toBeInTheDocument())
  })

  it('si el servidor rechaza el POST, conserva el formulario y muestra el error', async () => {
    catalogo.crearProducto.mockRejectedValue({ response: { status: 409 } })
    montar()
    await screen.findByRole('option', { name: 'Accesorios' })
    completarProducto()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/ya existe/i)
    expect(screen.getByDisplayValue('TP009')).toBeInTheDocument()
    expect(catalogo.listarProductos).not.toHaveBeenCalled()
  })

  it('si falla el DELETE, mantiene el producto visible', async () => {
    productosApi = [{ ...productoBase }]
    catalogo.eliminarProducto.mockRejectedValue({ response: { status: 500 } })
    montar('/admin/productos')
    const fila = (await screen.findByText('TP009')).closest('tr')
    fireEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo eliminar/i)
    expect(screen.getByText('TP009')).toBeInTheDocument()
  })

  it('no muestra inventario de respaldo cuando falla GET', async () => {
    catalogo.listarProductos.mockRejectedValue({ response: { status: 500 } })
    montar('/admin/productos')
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudieron cargar/i)
    expect(screen.queryByText('TP009')).not.toBeInTheDocument()
  })
})
