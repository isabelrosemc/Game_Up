// Obsoleto: los usuarios reales se administran mediante src/services/usuarioService.js.
// Se conserva temporalmente la API anterior para no romper el Dashboard en la etapa 1.
export function obtenerUsuarios() {
  return []
}

function noUsarPersistenciaLocal() {
  throw new Error('La gestión de usuarios debe utilizar la API Spring Boot, no localStorage.')
}

export const guardarUsuarios = noUsarPersistenciaLocal
export const eliminarUsuario = noUsarPersistenciaLocal
export const agregarUsuario = noUsarPersistenciaLocal
export const actualizarUsuario = noUsarPersistenciaLocal
