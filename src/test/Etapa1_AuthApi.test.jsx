import { describe, it, expect, beforeEach, vi } from 'vitest'
import axios from 'axios'
import api, { renovarSesion } from '../services/api'
import { registrarUsuario, logoutUsuario } from '../services/authService'
import { guardarSesionDeAuth, obtenerTokenSesion } from '../services/sessionStore'

const sesionEjemplo = {
  token: 'access-vigente', rol: 'CLIENTE',
  usuario: { id: 5, nombre: 'Prueba', correo: 'cliente@test.cl', rol: 'CLIENTE' },
}

describe('Etapa 1: API de autenticación (sin usuarios simulados)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('registro invoca API y no almacena contraseñas en el navegador', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: { id: 10, nombre: 'Ana', correo: 'ana@duoc.cl', rol: 'CLIENTE' },
    })
    await registrarUsuario({
      run: '123456785', nombre: 'Ana', apellidos: 'Rojas', correo: 'ana@duoc.cl',
      contrasena: 'ClaveSegura2026!', fechaNacimiento: '1990-01-01',
      region: 'Valparaiso', comuna: 'El Quisco', direccion: 'Calle 10',
    })
    expect(post).toHaveBeenCalledWith('/auth/register', expect.objectContaining({
      correo: 'ana@duoc.cl', contrasena: 'ClaveSegura2026!',
    }))
    expect(localStorage.getItem('levelupgamer_usuarios')).toBeNull()
    expect(localStorage.getItem('levelup_sesion')).toBeNull()
  })

  it('no crea cuenta local cuando el backend no responde', async () => {
    vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('Network Error'))
    await expect(registrarUsuario({ correo: 'prueba@test.cl' })).rejects.toThrow()
    expect(localStorage.getItem('levelupgamer_usuarios')).toBeNull()
  })

  it('refresh renueva JWT usando cookie y actualiza el acceso almacenado', async () => {
    guardarSesionDeAuth(sesionEjemplo, true)
    const post = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { ...sesionEjemplo, token: 'access-renovado' },
    })
    await renovarSesion()
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/refresh'), {},
      expect.objectContaining({ withCredentials: true })
    )
    expect(obtenerTokenSesion()).toBe('access-renovado')
  })

  it('logout llama al backend y elimina el acceso almacenado', async () => {
    guardarSesionDeAuth(sesionEjemplo, false)
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce({ status: 204 })
    await logoutUsuario()
    expect(post).toHaveBeenCalledWith('/auth/logout', {})
    expect(obtenerTokenSesion()).toBeNull()
  })
})
