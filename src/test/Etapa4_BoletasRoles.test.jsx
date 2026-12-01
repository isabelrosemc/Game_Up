import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AdminLayout from '../components/admin/AdminLayout'
import AdminProductos from '../pages/admin/AdminProductos'
import ListaBoletas from '../pages/boletas/ListaBoletas'
import BoletaDetalle from '../pages/boletas/BoletaDetalle'
import * as boletas from '../services/boletaService'
import * as catalogo from '../services/catalogoService'

const sesion = vi.hoisted(() => ({
  usuario: { id: 7, nombre: 'Vendedor', rol: 'VENDEDOR' },
  rol: 'VENDEDOR', esAdmin: false, esVendedor: true, esCliente: false,
  validandoSesion: false, cerrarSesion: vi.fn(),
}))
vi.mock('../context/AuthContext', () => ({ useAuth: () => sesion }))
vi.mock('../services/boletaService', () => ({
  listarBoletas: vi.fn(), listarMisBoletas: vi.fn(), obtenerBoletaPorId: vi.fn(),
}))
vi.mock('../services/catalogoService', () => ({
  listarProductos: vi.fn(), eliminarProducto: vi.fn(),
}))

const boleta = {
  id: 4, usuarioId: 9, fecha: '2026-11-30T21:11:00',
  tipoEntrega: 'estandar', subtotal: 29990, descuentoAplicado: 0,
  costoEnvio: 3990, total: 33980,
  detalles: [{ codigo: 'JM001', nombre: 'Catan', cantidad: 1, precioUnitario: 29990 }],
}

function cambiarRol(rol) {
  sesion.rol = rol
  sesion.usuario = { id: rol === 'CLIENTE' ? 9 : 7, nombre: 'Usuario de prueba', rol }
  sesion.esAdmin = rol === 'ADMINISTRADOR'
  sesion.esVendedor = rol === 'VENDEDOR'
  sesion.esCliente = rol === 'CLIENTE'
}

function montar(ruta) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<h1>Panel principal</h1>} />
          <Route path="boletas" element={<ListaBoletas />} />
          <Route path="boletas/:id" element={<BoletaDetalle />} />
          <Route path="productos" element={<AdminProductos />} />
          <Route path="usuarios" element={<h1>Usuarios administrativos</h1>} />
          <Route path="productos/nuevo" element={<h1>Nuevo producto</h1>} />
        </Route>
        <Route path="/mis-compras" element={<ListaBoletas propias />} />
        <Route path="/mis-compras/:id" element={<BoletaDetalle propia />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('Etapa 4: boletas y rutas por rol', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    cambiarRol('VENDEDOR')
    boletas.listarBoletas.mockResolvedValue([boleta])
    boletas.listarMisBoletas.mockResolvedValue([boleta])
    boletas.obtenerBoletaPorId.mockResolvedValue(boleta)
    catalogo.listarProductos.mockResolvedValue([{
      codigo: 'JM001', nombre: 'Catan', categoria: 'Juegos', precio: 29990,
      stock: 22, stockCritico: 5,
    }])
  })

  it('VENDEDOR consulta todas las boletas y no ve menú de usuarios', async () => {
    montar('/admin/boletas')
    expect(await screen.findByText('BOL-4')).toBeInTheDocument()
    expect(boletas.listarBoletas).toHaveBeenCalledTimes(1)
    expect(boletas.listarMisBoletas).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Boletas' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/admin/boletas/4')
  })

  it('VENDEDOR puede ver detalles de BOL-4 sin editarla', async () => {
    montar('/admin/boletas/4')
    expect(await screen.findByText('Catan')).toBeInTheDocument()
    expect(boletas.obtenerBoletaPorId).toHaveBeenCalledWith('4')
    expect(screen.getByText(/33\.980/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /guardar|eliminar/i })).not.toBeInTheDocument()
  })

  it('VENDEDOR es redirigido si intenta entrar a /admin/usuarios por URL', async () => {
    montar('/admin/usuarios')
    expect(await screen.findByText('BOL-4')).toBeInTheDocument()
    expect(screen.queryByText('Usuarios administrativos')).not.toBeInTheDocument()
  })

  it('VENDEDOR ve productos y stock en modo lectura', async () => {
    montar('/admin/productos')
    const fila = (await screen.findByText('JM001')).closest('tr')
    expect(within(fila).getByText('22')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /nuevo producto/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
    expect(catalogo.eliminarProducto).not.toHaveBeenCalled()
  })

  it('CLIENTE consulta exclusivamente su historial y no el listado global', async () => {
    cambiarRol('CLIENTE')
    montar('/mis-compras')
    expect(await screen.findByText('BOL-4')).toBeInTheDocument()
    expect(boletas.listarMisBoletas).toHaveBeenCalledTimes(1)
    expect(boletas.listarBoletas).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/mis-compras/4')
    expect(screen.queryByText('Cliente ID')).not.toBeInTheDocument()
  })

  it('CLIENTE no entra al panel vendedor ni puede consultar /boletas', () => {
    cambiarRol('CLIENTE')
    montar('/admin/boletas')
    expect(screen.getByText(/acceso restringido al panel de gestión/i)).toBeInTheDocument()
    expect(boletas.listarBoletas).not.toHaveBeenCalled()
  })

  it('VENDEDOR no puede consultar el historial privado de CLIENTE', () => {
    montar('/mis-compras')
    expect(screen.getByRole('heading', { name: 'Acceso no autorizado' })).toBeInTheDocument()
    expect(boletas.listarMisBoletas).not.toHaveBeenCalled()
  })

  it('CLIENTE recibe rechazo 403 al intentar consultar una boleta ajena', async () => {
    cambiarRol('CLIENTE')
    boletas.obtenerBoletaPorId.mockRejectedValue({ response: { status: 403 } })
    montar('/mis-compras/999')
    expect(await screen.findByRole('alert')).toHaveTextContent(/no tienes permiso/i)
    expect(boletas.obtenerBoletaPorId).toHaveBeenCalledWith('999')
    expect(screen.queryByText('Catan')).not.toBeInTheDocument()
  })

  it('un fallo de la API no se reemplaza por boletas ficticias', async () => {
    boletas.listarBoletas.mockRejectedValue({ response: { status: 500 } })
    montar('/admin/boletas')
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudieron consultar/i)
    expect(screen.queryByText('BOL-4')).not.toBeInTheDocument()
  })

  it('ADMINISTRADOR puede entrar a la lista completa y al menú de usuarios', async () => {
    cambiarRol('ADMINISTRADOR')
    montar('/admin/boletas')
    expect(await screen.findByText('BOL-4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument()
  })
})
