import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import axios from 'axios'
import { AuthProvider } from '../context/AuthContext'
import api from '../services/api'
import Login from '../pages/tienda/Login'

function montarLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<h1>Inicio de la tienda</h1>} />
        <Route path="/admin" element={<h1>Panel de administración</h1>} />
      </Routes>
      </AuthProvider>
    </MemoryRouter>
  )
}

const datosLogin = {
  token: 'jwt-del-servidor',
  rol: 'ADMINISTRADOR',
  usuario: { id: 1, nombre: 'Admin', correo: 'admin.demo@levelupgamer.test', rol: 'ADMINISTRADOR' },
}

describe('Área 1: Inicio de sesión real mediante API', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('1.1 Solo inicia sesión si el backend entrega JWT y usuario', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce({ data: datosLogin })
    montarLogin()
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'admin.demo@levelupgamer.test' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave-secreta' },
    })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    expect(await screen.findByRole('heading', { name: 'Panel de administración' })).toBeInTheDocument()
    expect(post).toHaveBeenCalledWith('/auth/login', {
      correo: 'admin.demo@levelupgamer.test',
      contrasena: 'clave-secreta',
    })
    expect(JSON.parse(localStorage.getItem('levelup_sesion')).rol).toBe('ADMINISTRADOR')
    expect(JSON.parse(localStorage.getItem('levelup_sesion')).token).toBe('jwt-del-servidor')
  })

  it('1.2 Rechaza 401 sin crear una sesión de respaldo', async () => {
    vi.spyOn(api, 'post').mockRejectedValueOnce({ response: { status: 401 } })
    montarLogin()
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'admin.demo@levelupgamer.test' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'incorrecta' },
    })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos')
    expect(localStorage.getItem('levelup_sesion')).toBeNull()
  })

  it('1.4 Si existe sesión de CLIENTE confirmada, redirige fuera del login', async () => {
    localStorage.setItem('levelup_sesion', JSON.stringify({
      token: 'jwt-anterior', id: 9, rol: 'CLIENTE', nombre: 'Mario',
    }))
    vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: {
        token: 'jwt-renovado', rol: 'CLIENTE',
        usuario: { id: 9, rol: 'CLIENTE', nombre: 'Mario', correo: 'test@example.com' },
      },
    })
    montarLogin()

    expect(await screen.findByRole('heading', { name: 'Inicio de la tienda' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /iniciar sesión/i })).not.toBeInTheDocument()
  })

  it('1.3 No inicia sesión cuando el backend está desconectado', async () => {
    vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('Network Error'))
    montarLogin()
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'admin.demo@levelupgamer.test' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave-secreta' },
    })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar al servidor')
    expect(localStorage.getItem('levelup_sesion')).toBeNull()
  })
})
