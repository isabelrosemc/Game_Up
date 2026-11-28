import api from './api'

export async function listarUsuarios() {
  const { data } = await api.get('/usuarios')
  return Array.isArray(data) ? data : []
}

export async function obtenerUsuarioPorId(id) {
  const { data } = await api.get(`/usuarios/${id}`)
  return data
}

export async function actualizarRolUsuario(id, rol) {
  const { data } = await api.put(`/usuarios/${id}/rol`, { rol })
  return data
}