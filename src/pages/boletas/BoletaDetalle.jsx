import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { obtenerBoletaPorId } from '../../services/boletaService'
import { formatearPrecio, mostrarFechaBoleta } from '../../utils/formato'
import { mensajeErrorApi } from '../../utils/mensajeErrorApi'
import '../../styles/boletas.css'

function datosDetalle(item) {
  return {
    codigo: item?.codigo ?? item?.productoCodigo ?? item?.producto?.codigo ?? '—',
    nombre: item?.nombre ?? item?.producto?.nombre ?? 'Producto',
    cantidad: Number(item?.cantidad) || 0,
    precio: Number(item?.precioUnitario) || 0,
  }
}

export default function BoletaDetalle({ propia = false }) {
  const { id } = useParams()
  const { usuario, esCliente, esAdmin, esVendedor, validandoSesion } = useAuth()
  const autorizado = propia ? Boolean(usuario && (esCliente || esAdmin)) : Boolean(esAdmin || esVendedor)
  const [consulta, setConsulta] = useState(null)
  const clave = `${id}:${usuario?.id ?? 'anonimo'}:${propia}`
  const actual = consulta?.clave === clave ? consulta : null
  const boleta = actual?.boleta ?? null
  const error = actual?.error ?? ''
  const cargando = !actual
  const volver = propia ? '/mis-compras' : '/admin/boletas'

  useEffect(() => {
    if (validandoSesion || !autorizado) return
    let activo = true
    // El servidor autoriza la consulta por ID. Un CLIENTE no puede ver boletas ajenas.
    obtenerBoletaPorId(id)
      .then((datos) => { if (activo) setConsulta({ clave, boleta: datos, error: '' }) })
      .catch((err) => { if (activo) setConsulta({ clave, boleta: null, error: mensajeErrorApi(err, 'No se pudo consultar la boleta.') }) })
    return () => { activo = false }
  }, [id, clave, autorizado, validandoSesion])

  if (validandoSesion) return <main className="main-container"><p role="status">Validando sesión...</p></main>
  if (!autorizado) return <main className="main-container"><h1>Acceso no autorizado</h1><Link to="/">Volver a la tienda</Link></main>

  return (
    <section className="boletas-vista">
      <header className="boletas-cabecera">
        <div>
          <h1>Detalle de boleta BOL-{id}</h1>
          <p>Consulta la información y los importes de este pedido.</p>
        </div>
        <Link className="boton" to={volver}>Volver a boletas</Link>
      </header>
      {cargando && <p role="status">Consultando boleta...</p>}
      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      {!cargando && boleta && (
        <div className="boletas-detalle">
          <dl className="boletas-resumen">
            <div><dt>Fecha</dt><dd>{mostrarFechaBoleta(boleta.fecha)}</dd></div>
            <div><dt>Cliente ID</dt><dd>{boleta.usuarioId ?? boleta.usuario?.id ?? '—'}</dd></div>
            <div><dt>Tipo de entrega</dt><dd>{boleta.tipoEntrega === 'express' ? 'Despacho express' : 'Despacho estándar'}</dd></div>
          </dl>
          <div className="boletas-tabla-scroll">
            <table className="boletas-tabla">
              <thead><tr><th scope="col">Código</th><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Precio unitario</th><th scope="col">Subtotal</th></tr></thead>
              <tbody>
                {(Array.isArray(boleta.detalles) ? boleta.detalles : []).map((detalle, i) => {
                  const item = datosDetalle(detalle)
                  return <tr key={`${item.codigo}-${i}`}>
                    <td>{item.codigo}</td><td>{item.nombre}</td><td>{item.cantidad}</td>
                    <td>{formatearPrecio(item.precio)}</td><td>{formatearPrecio(item.precio * item.cantidad)}</td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
          <dl className="boletas-totales">
            <div><dt>Subtotal</dt><dd>{formatearPrecio(boleta.subtotal)}</dd></div>
            <div><dt>Descuento aplicado</dt><dd>−{formatearPrecio(boleta.descuentoAplicado)}</dd></div>
            <div><dt>Envío</dt><dd>{formatearPrecio(boleta.costoEnvio)}</dd></div>
            <div className="boletas-total"><dt>Total confirmado</dt><dd>{formatearPrecio(boleta.total)}</dd></div>
          </dl>
        </div>
      )}
    </section>
  )
}
