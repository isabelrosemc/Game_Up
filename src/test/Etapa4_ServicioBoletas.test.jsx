import api from '../services/api'
import { listarBoletas, listarMisBoletas, obtenerBoletaPorId } from '../services/boletaService'

beforeEach(() => vi.restoreAllMocks())

describe('Etapa 4: contrato de lectura de boletas', () => {
  it('VENDEDOR/ADMINISTRADOR solicitan GET /boletas', async () => {
    const consulta = vi.spyOn(api, 'get').mockResolvedValue({ data: [{ id: 4 }] })
    expect(await listarBoletas()).toEqual([{ id: 4 }])
    expect(consulta).toHaveBeenCalledWith('/boletas')
  })
  it('el historial propio utiliza GET /boletas/mias', async () => {
    const consulta = vi.spyOn(api, 'get').mockResolvedValue({ data: [{ id: 4 }] })
    expect(await listarMisBoletas()).toEqual([{ id: 4 }])
    expect(consulta).toHaveBeenCalledWith('/boletas/mias')
  })
  it('el detalle utiliza GET /boletas/{id}', async () => {
    const consulta = vi.spyOn(api, 'get').mockResolvedValue({ data: { id: 4 } })
    expect(await obtenerBoletaPorId('4')).toEqual({ id: 4 })
    expect(consulta).toHaveBeenCalledWith('/boletas/4')
  })
  it('no sustituye por boletas locales un error de servidor al consultar /mias', async () => {
    vi.spyOn(api, 'get').mockRejectedValue({ response: { status: 403 } })
    await expect(listarMisBoletas()).rejects.toMatchObject({ response: { status: 403 } })
  })
})
