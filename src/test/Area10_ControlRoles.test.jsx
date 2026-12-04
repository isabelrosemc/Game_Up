import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import axios from 'axios'
import { AuthProvider } from '../context/AuthContext'
import AdminLayout from '../components/admin/AdminLayout'

function prepararSesion(rol) {
  localStorage.setItem('levelup_sesion', JSON.stringify({
    token: 'jwt-almacenado', id: 1, rol, nombre: 'Persona de prueba',
  }))
  vi.spyOn(axios, 'post').mockResolvedValue({
    data: {
      token: 'jwt-renovado', rol,
      usuario: { id: 1, nombre: 'Persona de prueba', rol, correo: 'cuenta@test.local' },
    },
  })
}

function montarPanel() {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <AuthProvider>
        <Routes>
          <Route path="/admin" element={<AdminLayout />} />
          <Route path="/admin/productos" element={<AdminLayout />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Área 10: Acceso según rol confirmado por backend', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('10.1 Permite menú administrativo después de renovar token ADMINISTRADOR', async () => {
    prepararSesion('ADMINISTRADOR')
    montarPanel()
    expect(await screen.findByRole('link', { name: 'Usuarios' })).toBeInTheDocument()
  })

  it('10.2 Impide acceder al panel con un CLIENTE', async () => {
    prepararSesion('CLIENTE')
    montarPanel()
    expect(await screen.findByText(/acceso restringido al panel de gestión/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
  })
})
