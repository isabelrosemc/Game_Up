import { correoPermitido } from '../utils/validacionesCheckout'

describe('Área 4: Validación de correo en checkout', () => {
  it('4.1 Acepta correos con formato válido, incluido el dominio registrado por el cliente', () => {
    expect(correoPermitido('alumno@duoc.cl')).toBe(true)
    expect(correoPermitido('docente@profesor.duoc.cl')).toBe(true)
    expect(correoPermitido('cliente@gmail.com')).toBe(true)
    expect(correoPermitido('cliente@duocuc.cl')).toBe(true)
    expect(correoPermitido('cliente@hotmail.com')).toBe(true)
  })

  it('4.2 Rechaza correos mal formados', () => {
    expect(correoPermitido('sin-arroba.example.com')).toBe(false)
    expect(correoPermitido('cliente@@gmail.com')).toBe(false)
    expect(correoPermitido('cliente@')).toBe(false)
  })
})
