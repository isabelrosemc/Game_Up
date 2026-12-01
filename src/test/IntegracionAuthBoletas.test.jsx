import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '../services/api'
import { loginUsuario, registrarUsuario } from '../services/authService'
import { crearBoleta } from '../services/boletaService'

describe('Pruebas de integración: Login, Registro, boletaService y Checkout', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('envía correo y contraseña a Spring Boot y recibe un JWT sin crear sesión por su cuenta', async () => {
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
    expect(localStorage.getItem('levelup_sesion')).toBeNull()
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

  it('envía solo tipoEntrega y detalles válidos en crearBoleta', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: { id: 55, total: 59980, costoEnvio: 3990 },
    })

    const boleta = await crearBoleta({
      tipoEntrega: 'estandar',
      detalles: [{ codigo: 'JM001', cantidad: 2, precio: 1 }],
    })

    expect(api.post).toHaveBeenCalledWith('/boletas', {
      tipoEntrega: 'estandar',
      detalles: [{ codigo: 'JM001', cantidad: 2 }],
    })
    expect(boleta.id).toBe(55)
  })

  it('no confirma la compra si el backend responde 500', async () => {
    vi.spyOn(api, 'post').mockRejectedValueOnce({ response: { status: 500 } })
    await expect(crearBoleta({
      tipoEntrega: 'express', detalles: [{ codigo: 'AC001', cantidad: 1 }],
    })).rejects.toMatchObject({ response: { status: 500 } })
  })
})
