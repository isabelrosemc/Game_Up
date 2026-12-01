// Convierte 29990 en "$29.990" chilean po loko.
export function formatearPrecio(valor) {
  return '$' + Number(valor).toLocaleString('es-CL')
}
// Formato de fecha consistente entre listado y detalle de boletas.
export function mostrarFechaBoleta(fecha) {
  if (!fecha) return '—'
  const fechaValida = new Date(fecha)
  return Number.isNaN(fechaValida.getTime())
    ? String(fecha).replace('T', ' ')
    : new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' }).format(fechaValida)
}
