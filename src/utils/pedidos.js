// La pasarela de pago de la entrega es una SIMULACIÓN.
// La compra real (boleta y stock en MariaDB) se confirma exclusivamente en POST /api/boletas.
// No guardar datos de tarjetas ni presentar esto como un cobro real.
export const TARJETA_RECHAZADA = '4000000000000002'

export async function procesarPago({ metodoPago, tarjeta }) {
  const numero = (tarjeta?.numero ?? '').replace(/\s/g, '')
  if (metodoPago === 'tarjeta' && numero === TARJETA_RECHAZADA) {
    return { exito: false, motivo: 'La tarjeta de demostración fue rechazada. Prueba otro medio.' }
  }
  return { exito: true }
}
