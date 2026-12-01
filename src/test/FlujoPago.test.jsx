import { procesarPago, TARJETA_RECHAZADA } from '../utils/pedidos'
import { construirSolicitudBoleta } from '../services/boletaService'

describe('Pago de demostración y envío seguro de boletas', () => {
  it('rechaza la tarjeta configurada para la demostración', async () => {
    const respuesta = await procesarPago({ metodoPago: 'tarjeta', tarjeta: { numero: TARJETA_RECHAZADA } })
    expect(respuesta.exito).toBe(false)
    expect(respuesta.motivo).toMatch(/rechazad/i)
  })

  it('no interpreta un pago simulado como una boleta creada', async () => {
    const respuesta = await procesarPago({ metodoPago: 'webpay' })
    expect(respuesta).toEqual({ exito: true })
    expect(respuesta).not.toHaveProperty('id')
  })

  it('la solicitud solo contiene códigos, cantidades y entrega', () => {
    const payload = construirSolicitudBoleta({
      tipoEntrega: 'express',
      detalles: [{ codigo: 'AC001', cantidad: 2, precio: 1, total: 1 }],
      subtotal: 1,
      descuentoAplicado: 9000,
    })
    expect(payload).toEqual({ tipoEntrega: 'express', detalles: [{ codigo: 'AC001', cantidad: 2 }] })
  })

  it('rechaza cantidades inválidas antes de enviar a Spring Boot', () => {
    expect(() => construirSolicitudBoleta({
      tipoEntrega: 'estandar', detalles: [{ codigo: 'AC001', cantidad: -2 }],
    })).toThrow(/cantidad/i)
  })
})
