import api from './api'

function normalizarTipoEntrega(tipoEntrega) {
  if (!tipoEntrega) return 'RETIRO_TIENDA'
  const limpio = String(tipoEntrega).trim().toUpperCase()
  if (limpio.includes('RETIRO')) return 'RETIRO_TIENDA'
  if (limpio.includes('ENVIO') || limpio.includes('DOMICILIO') || limpio.includes('DESPACHO')) {
    return 'ENVIO_DOMICILIO'
  }
  return limpio
}

export async function crearBoleta(datosBoleta) {
  const itemsFuente = Array.isArray(datosBoleta?.detalles)
    ? datosBoleta.detalles
    : Array.isArray(datosBoleta?.items)
      ? datosBoleta.items
      : []

  const detalles = itemsFuente
    .map((item) => ({
      codigo: String(item?.codigo ?? item?.productoCodigo ?? '').trim(),
      cantidad: Math.max(1, Number(item?.cantidad ?? 1)),
    }))
    .filter((d) => d.codigo.length > 0)

  const payload = {
    tipoEntrega: normalizarTipoEntrega(datosBoleta?.tipoEntrega),
    detalles,
  }

  const { data } = await api.post('/boletas', payload)
  return data
}

export async function listarBoletas() {
  const { data } = await api.get('/boletas')
  return Array.isArray(data) ? data : []
}