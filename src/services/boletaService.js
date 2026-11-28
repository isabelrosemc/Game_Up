import api from './api'

export async function crearBoleta(datosBoleta) {
  const payload = {
    items: Array.isArray(datosBoleta?.items) ? datosBoleta.items : [],
    subtotal: Number(datosBoleta?.subtotal ?? 0),
    descuento: Number(datosBoleta?.descuento ?? 0),
    total: Number(datosBoleta?.total ?? 0),
    correoCliente: datosBoleta?.correoCliente?.trim() ?? '',
  }

  const { data } = await api.post('/boletas', payload)
  return data
}

export async function listarBoletas() {
  const { data } = await api.get('/boletas')
  return Array.isArray(data) ? data : []
}