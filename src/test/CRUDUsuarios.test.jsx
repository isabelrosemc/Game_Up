import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AdminUsuarios from '../pages/admin/AdminUsuarios'
import AdminUsuarioForm from '../pages/admin/AdminUsuarioForm'
import * as usuarios from '../services/usuarioService'

vi.mock('../services/usuarioService', () => ({
  listarUsuarios: vi.fn(), obtenerUsuarioPorId: vi.fn(), crearUsuario: vi.fn(),
  actualizarUsuario: vi.fn(), eliminarUsuario: vi.fn(),
}))

const usuarioApi = {
  id: 91, run: '123456785', nombre: 'Daniela', apellidos: 'Rivas',
  correo: 'daniela@gmail.com', rol: 'VENDEDOR', fechaNacimiento: '1995-01-01',
  region: 'Metropolitana de Santiago', comuna: 'Providencia', direccion: 'Calle 123',
}

function montar(ruta = '/admin/usuarios/nuevo') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/usuarios" element={<AdminUsuarios />} />
        <Route path="/admin/usuarios/nuevo" element={<AdminUsuarioForm />} />
        <Route path="/admin/usuarios/editar/:run" element={<AdminUsuarioForm />} />
      </Routes>
    </MemoryRouter>
  )
}

function completarUsuario() {
  fireEvent.change(screen.getByLabelText('RUN'), { target: { value: '123456785' } })
  fireEvent.change(screen.getByLabelText('Tipo de usuario'), { target: { value: 'Vendedor' } })
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Daniela' } })
  fireEvent.change(screen.getByLabelText('Apellidos'), { target: { value: 'Rivas' } })
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'daniela@gmail.com' } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave12345' } })
  fireEvent.change(screen.getByLabelText('Fecha de nacimiento'), { target: { value: '1995-01-01' } })
  fireEvent.change(screen.getByLabelText('Región'), { target: { value: 'Metropolitana de Santiago' } })
  fireEvent.change(screen.getByLabelText('Comuna'), { target: { value: 'Providencia' } })
  fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Calle 123' } })
}

describe('CRUD administrativo real de usuarios', () => {
  let usuariosApi
  beforeEach(() => {
    vi.resetAllMocks()
    usuariosApi = []
    usuarios.listarUsuarios.mockImplementation(async () => [...usuariosApi])
    usuarios.obtenerUsuarioPorId.mockImplementation(async (id) => usuariosApi.find((u) => u.id === Number(id)))
    usuarios.crearUsuario.mockImplementation(async (datos) => {
      const registrado = { ...datos, id: 91 }
      delete registrado.contrasena
      usuariosApi.push(registrado)
      return registrado
    })
    usuarios.actualizarUsuario.mockImplementation(async (id, datos) => {
      usuariosApi = usuariosApi.map((u) => u.id === Number(id) ? { ...u, ...datos } : u)
      return usuariosApi.find((u) => u.id === Number(id))
    })
    usuarios.eliminarUsuario.mockImplementation(async (id) => {
      usuariosApi = usuariosApi.filter((u) => u.id !== Number(id))
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })
  afterEach(() => vi.restoreAllMocks())

  it('crea, edita y elimina usando las APIs y el ID real del usuario', async () => {
    montar()
    completarUsuario()
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))
    await waitFor(() => expect(usuarios.crearUsuario).toHaveBeenCalledWith(expect.objectContaining({
      run: '123456785', correo: 'daniela@gmail.com', contrasena: 'clave12345', rol: 'VENDEDOR',
    })))
    const payloadCreacion = usuarios.crearUsuario.mock.calls[0][0]
    expect(payloadCreacion).not.toHaveProperty('tipoUsuario')
    expect(payloadCreacion).not.toHaveProperty('email')

    const fila = (await screen.findByText('123456785')).closest('tr')
    fireEvent.click(within(fila).getByRole('link', { name: 'Editar' }))
    expect(await screen.findByDisplayValue('Daniela')).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Daniela Editada' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(usuarios.actualizarUsuario).toHaveBeenCalledWith(
      91, expect.objectContaining({ nombre: 'Daniela Editada', rol: 'VENDEDOR' })
    ))
    expect(usuarios.actualizarUsuario.mock.calls[0][1]).not.toHaveProperty('contrasena')
    expect(usuarios.actualizarUsuario.mock.calls[0][1]).not.toHaveProperty('run')

    const filaEditada = (await screen.findByText('123456785')).closest('tr')
    fireEvent.click(within(filaEditada).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(usuarios.eliminarUsuario).toHaveBeenCalledWith(91))
    await waitFor(() => expect(screen.queryByText('123456785')).not.toBeInTheDocument())
  })

  it('muestra conflicto de correo y conserva el formulario si el backend rechaza el POST', async () => {
    usuarios.crearUsuario.mockRejectedValue({ response: { status: 409 } })
    montar()
    completarUsuario()
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/ya existe/i)
    expect(screen.getByDisplayValue('daniela@gmail.com')).toBeInTheDocument()
  })

  it('exige contraseñas de 8 a 72 caracteres en creación', async () => {
    montar()
    completarUsuario()
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))
    expect(await screen.findByText(/entre 8 y 72 caracteres/i)).toBeInTheDocument()
    expect(usuarios.crearUsuario).not.toHaveBeenCalled()
  })

  it('si falla el DELETE, mantiene el usuario listado', async () => {
    usuariosApi = [{ ...usuarioApi }]
    usuarios.eliminarUsuario.mockRejectedValue({ response: { status: 403 } })
    montar('/admin/usuarios')
    const fila = (await screen.findByText('123456785')).closest('tr')
    fireEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/permiso/i)
    expect(screen.getByText('123456785')).toBeInTheDocument()
  })
})
