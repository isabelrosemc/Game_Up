import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import api from '../services/api'
import { loginUsuario, registrarUsuario } from '../services/authService'
import { crearBoleta } from '../services/boletaService'
import { AuthProvider } from '../context/AuthContext'
import { CarritoProvider } from '../context/CarritoContext'
import Login from '../pages/tienda/Login'
import Registro from '../pages/tienda/Registro'
import Checkout from '../pages/tienda/Checkout'
import { obtenerProductos } from '../utils/productos'

describe('Pruebas de integración: Login, Registro, boletaService y Checkout', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('envía correo y contraseña en loginUsuario y guarda el token en sesión', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: {
        token: 'jwt-prueba-123',
        rol: 'CLIENTE',
        usuario: { id: 1, nombre: 'Ana', correo: 'ana@duoc.cl', rol: 'CLIENTE' },
      },
    })

    const res = await loginUsuario({ correo: 'ana@duoc.cl', contrasena: '123' })
    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      correo: 'ana@duoc.cl',
      contrasena: '123',
    })
    expect(res.token).toBe('jwt-prueba-123')
    expect(JSON.parse(localStorage.getItem('levelup_sesion')).token).toBe('jwt-prueba-123')
  })

  it('envía los campos requeridos en registrarUsuario', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { id: 10, correo: 'ana@duoc.cl' } })

    const payload = {
      run: '19011022K',
      nombre: 'Ana',
      apellidos: 'Rojas',
      correo: 'ana@duoc.cl',
      contrasena: 'password123',
      fechaNacimiento: '1998-05-10',
      region: 'Metropolitana de Santiago',
      comuna: 'Providencia',
      direccion: 'Av. Providencia 123',
    }
    await registrarUsuario(payload)
    expect(api.post).toHaveBeenCalledWith('/auth/register', payload)
  })

  it('normaliza tipoEntrega y detalles en crearBoleta', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: { id: 55, total: 59980, costoEnvio: 3990 },
    })

    const boleta = await crearBoleta({
      tipoEntrega: 'domicilio',
      detalles: [{ codigo: 'JM001', cantidad: 2 }],
    })

    expect(api.post).toHaveBeenCalledWith('/boletas', {
      tipoEntrega: 'ENVIO_DOMICILIO',
      detalles: [{ codigo: 'JM001', cantidad: 2 }],
    })
    expect(boleta.id).toBe(55)
  })

  it('envía boleta desde Checkout, limpia el carrito y redirige a compra exitosa', async () => {
    const producto = obtenerProductos().find((p) => p.codigo === 'AC001')
    localStorage.setItem(
      'levelup_carrito',
      JSON.stringify([{ ...producto, cantidad: 1 }])
    )
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: { id: 99, total: 51982, costoEnvio: 3990, descuentoAplicado: 11998 },
    })

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <AuthProvider>
          <CarritoProvider>
            <Routes>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/compra/exitosa" element={<div>Compra confirmada</div>} />
            </Routes>
          </CarritoProvider>
        </AuthProvider>
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/nombre/i), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText(/apellidos/i), { target: { value: 'Rojas' } })
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'ana@duoc.cl' },
    })
    fireEvent.change(screen.getByLabelText(/región/i), {
      target: { value: 'Metropolitana de Santiago' },
    })
    fireEvent.change(screen.getByLabelText(/comuna/i), {
      target: { value: 'Providencia' },
    })
    fireEvent.change(screen.getByLabelText(/dirección/i), {
      target: { value: 'Av. Providencia 123' },
    })
    fireEvent.click(screen.getByRole('checkbox', { name: /términos y condiciones/i }))
    fireEvent.click(screen.getByRole('button', { name: /confirmar y pagar/i }))

    await waitFor(() => {
      expect(screen.getByText(/compra confirmada/i)).toBeInTheDocument()
    })
    expect(api.post).toHaveBeenCalledWith(
      '/boletas',
      expect.objectContaining({
        detalles: [{ codigo: 'AC001', cantidad: 1 }],
      })
    )
  })
})