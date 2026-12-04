import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import api from '../services/api'
import { CarritoProvider, useCarrito } from '../context/CarritoContext'
import { obtenerProductos } from '../utils/productos'
import Checkout from '../pages/tienda/Checkout'
import CompraExitosa from '../pages/tienda/CompraExitosa'

const auth = vi.hoisted(() => ({
  usuario: { id: 6, nombre: 'Ana', apellidos: 'Rojas', correo: 'ana@duoc.cl', descuentoDuoc: true, rol: 'CLIENTE' },
  esCliente: true,
  esAdmin: false,
  validandoSesion: false,
}))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }))

const boletaRespuesta = {
  id: 101, fecha: '2026-11-30T20:00:00', subtotal: 59990,
  descuentoAplicado: 11998, costoEnvio: 3990, total: 51982,
  tipoEntrega: 'estandar',
  detalles: [{ codigo: 'AC001', nombre: 'Control Xbox', cantidad: 1, precioUnitario: 59990 }],
}

function montarCheckout() {
  const producto = obtenerProductos().find((item) => item.codigo === 'AC001')
  localStorage.setItem('levelup_carrito', JSON.stringify([{ ...producto, cantidad: 1 }]))
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <CarritoProvider>
        <Routes>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/compra/exitosa/:id" element={<CompraExitosa />} />
        </Routes>
      </CarritoProvider>
    </MemoryRouter>
  )
}

function completarFormulario() {
  fireEvent.change(screen.getByLabelText(/nombre/i), { target: { value: 'Ana' } })
  fireEvent.change(screen.getByLabelText(/apellidos/i), { target: { value: 'Rojas' } })
  fireEvent.change(screen.getByLabelText(/región/i), { target: { value: 'Metropolitana de Santiago' } })
  fireEvent.change(screen.getByLabelText(/comuna/i), { target: { value: 'Providencia' } })
  fireEvent.change(screen.getByLabelText(/dirección/i), { target: { value: 'Av. Providencia 123' } })
  fireEvent.click(screen.getByRole('checkbox', { name: /términos y condiciones/i }))
}

const confirmar = () => fireEvent.click(screen.getByRole('button', { name: /confirmar compra de prueba/i }))

function NuevoProductoServidor() {
  const { agregar, carrito } = useCarrito()
  const producto = { codigo: 'NUEVO123', nombre: 'Producto del servidor', precio: 12000, stock: 3 }
  return <><button onClick={() => agregar(producto)}>Agregar producto API</button><output data-testid="codigo">{carrito[0]?.codigo}</output></>
}

describe('Etapa 2: compras exclusivamente confirmadas por Spring Boot', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    auth.usuario = { id: 6, nombre: 'Ana', apellidos: 'Rojas', correo: 'ana@duoc.cl', descuentoDuoc: true, rol: 'CLIENTE' }
    auth.esCliente = true
    auth.esAdmin = false
    auth.validandoSesion = false
    // La sincronización de catálogo no depende de un backend externo en pruebas.
    vi.spyOn(api, 'get').mockImplementation((ruta) => Promise.resolve({
      data: ruta === '/boletas/101' ? boletaRespuesta : obtenerProductos(),
    }))
  })

  it('crea boleta real y consulta el mismo ID al mostrar comprobante', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: boletaRespuesta })
    montarCheckout()
    completarFormulario()
    confirmar()

    expect(await screen.findByText(/BOL-101/i)).toBeInTheDocument()
    expect(post).toHaveBeenCalledWith('/boletas', {
      tipoEntrega: 'estandar', detalles: [{ codigo: 'AC001', cantidad: 1 }],
    })
    expect(api.get).toHaveBeenCalledWith('/boletas/101')
    expect(JSON.parse(localStorage.getItem('levelup_carrito'))).toEqual([])
    // La API descontó stock. React no debe volver a modificar el inventario local.
    expect(obtenerProductos().find((p) => p.codigo === 'AC001').stock).toBe(40)
  })

  it('mantiene el carrito cuando el servidor responde 500', async () => {
    vi.spyOn(api, 'post').mockRejectedValue({ response: { status: 500 } })
    montarCheckout()
    completarFormulario()
    confirmar()
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo confirmar la boleta/i)
    expect(JSON.parse(localStorage.getItem('levelup_carrito'))).toHaveLength(1)
    expect(screen.queryByText(/BOL-101/i)).not.toBeInTheDocument()
  })

  it('mantiene el carrito si se pierde la conexión', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(new Error('Network Error'))
    montarCheckout()
    completarFormulario()
    confirmar()
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos confirmar la compra/i)
    expect(JSON.parse(localStorage.getItem('levelup_carrito'))).toHaveLength(1)
  })

  it('admite en el carrito productos nuevos de la API, sin depender del inventario local', () => {
    render(<CarritoProvider><NuevoProductoServidor /></CarritoProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto API' }))
    expect(screen.getByTestId('codigo')).toHaveTextContent('NUEVO123')
  })

  it('exige autenticación para mostrar checkout', async () => {
    auth.usuario = null
    auth.esCliente = false
    await act(async () => { montarCheckout() })
    expect(screen.getByRole('heading', { name: /inicia sesión para comprar/i })).toBeInTheDocument()
  })

  it('no habilita compras con rol VENDEDOR', async () => {
    auth.usuario = { id: 7, rol: 'VENDEDOR' }
    auth.esCliente = false
    await act(async () => { montarCheckout() })
    expect(screen.getByRole('heading', { name: /compra no disponible/i })).toBeInTheDocument()
  })
})
