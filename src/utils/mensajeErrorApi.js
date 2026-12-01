// Los errores de la API pueden llegar como texto o como un objeto JSON.
// Nunca mostrar tokens, contraseñas ni detalles internos de Axios al usuario.
export function mensajeErrorApi(error, respaldo = 'No se pudo completar la operación.') {
  const codigo = error?.response?.status
  const datos = error?.response?.data
  if (typeof datos === 'string' && datos.trim()) return datos.trim()
  const mensaje = datos?.mensaje ?? datos?.message
  if (typeof mensaje === 'string' && mensaje.trim()) return mensaje.trim()
  if (codigo === 401) return 'Tu sesión venció. Inicia sesión nuevamente.'
  if (codigo === 403) return 'No tienes permiso para realizar esta operación.'
  if (codigo === 404) return 'El registro solicitado ya no existe.'
  if (codigo === 409) return 'El registro ya existe o está relacionado con otros datos.'
  if (codigo === 400) return 'Revisa los datos ingresados e intenta nuevamente.'
  if (!error?.response) return 'No se pudo conectar con el servidor. Comprueba que Spring Boot esté funcionando.'
  return respaldo
}
