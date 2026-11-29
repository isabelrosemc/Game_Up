import api from './api'

export async function listarUsuarios() {
  const { data } = await api.get('/usuarios')
  return Array.isArray(data) ? data : []
}

export async function obtenerUsuarioPorId(id) {
  const { data } = await api.get(`/usuarios/${id}`)
  return data
}

export async function crearUsuario(datosUsuario) {
  const { data } = await api.post('/usuarios', datosUsuario)
  return data
}

export async function actualizarUsuario(id, datosUsuario) {
  const { data } = await api.put(`/usuarios/${id}`, datosUsuario)
  return data
}

export async function actualizarRolUsuario(id, rol) {
  const { data } = await api.put(`/usuarios/${id}/rol`, { rol })
  return data
}

export async function eliminarUsuario(id) {
  await api.delete(`/usuarios/${id}`)
}