import api from './api'

const TIPOS_ENTREGA = new Set(['estandar', 'express'])

// El backend determina precios, descuentos, stock y totales. Nunca enviarlos desde React.
export function construirSolicitudBoleta({ tipoEntrega, detalles } = {}) {
  const entrega = String(tipoEntrega ?? '').trim().toLowerCase()
  if (!TIPOS_ENTREGA.has(entrega)) {
    throw new Error('Selecciona un tipo de entrega válido.')
  }
  if (!Array.isArray(detalles) || detalles.length === 0) {
    throw new Error('Agrega al menos un producto al carrito.')
  }

  const productos = new Map()
  for (const item of detalles) {
    const codigo = String(item?.codigo ?? '').trim()
    const cantidad = Number(item?.cantidad)
    if (!codigo || !Number.isSafeInteger(cantidad) || cantidad < 1) {
      throw new Error('El carrito contiene productos o cantidades inválidas.')
    }
    productos.set(codigo, (productos.get(codigo) ?? 0) + cantidad)
  }

  return {
    tipoEntrega: entrega,
    detalles: Array.from(productos, ([codigo, cantidad]) => ({ codigo, cantidad })),
  }
}

export async function crearBoleta(datosBoleta) {
  const payload = construirSolicitudBoleta(datosBoleta)
  const { data } = await api.post('/boletas', payload)
  if (!Number.isSafeInteger(Number(data?.id)) || Number(data.id) < 1 || !Number.isFinite(Number(data?.total))) {
    // Si se recibió una respuesta inesperada, puede existir una boleta en MariaDB.
    // No se debe crear un pedido ficticio como alternativa.
    throw new Error('Respuesta de boleta no válida. Revisa tus boletas antes de intentar otra compra.')
  }
  return data
}

export async function obtenerBoletaPorId(id) {
  if (!/^[1-9]\d*$/.test(String(id))) throw new Error('Número de boleta inválido.')
  const { data } = await api.get(`/boletas/${id}`)
  return data
}

export async function listarBoletas() {
  const { data } = await api.get('/boletas')
  if (!Array.isArray(data)) throw new Error('Respuesta de boletas no válida.')
  return data
}

// El historial del cliente nunca solicita /boletas (listado global).
export async function listarMisBoletas() {
  const { data } = await api.get('/boletas/mias')
  if (!Array.isArray(data)) throw new Error('Respuesta de historial no válida.')
  return data
}
