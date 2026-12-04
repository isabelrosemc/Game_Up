import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PasosCompra from '../../components/PasosCompra'
import ResumenPedido from '../../components/ResumenPedido'
import { formatearPrecio } from '../../utils/formato'
import { obtenerBoletaPorId } from '../../services/boletaService'
import { useAuth } from '../../context/AuthContext'

function detalleVisual(detalle) {
  return {
    codigo: detalle?.codigo ?? detalle?.producto?.codigo ?? detalle?.productoCodigo ?? detalle?.id,
    nombre: detalle?.nombre ?? detalle?.producto?.nombre ?? detalle?.codigo ?? 'Producto',
    cantidad: Number(detalle?.cantidad) || 0,
    precio: Number(detalle?.precioUnitario) || 0,
  }
}

export default function CompraExitosa() {
  const { id } = useParams()
  const { usuario, validandoSesion } = useAuth()
  const [consulta, setConsulta] = useState(null)
  const clave = `${id}:${usuario?.id ?? 'anonimo'}`
  const actual = consulta?.clave === clave ? consulta : null
  const boleta = actual?.boleta ?? null
  const error = actual?.error ?? ''
  const cargando = Boolean(usuario && !actual)

  useEffect(() => {
    if (validandoSesion || !usuario) return
    let activo = true
    obtenerBoletaPorId(id)
      .then((datos) => { if (activo) setConsulta({ clave, boleta: datos, error: '' }) })
      .catch(() => { if (activo) setConsulta({ clave, boleta: null, error: 'No pudimos recuperar la boleta desde MariaDB. Comprueba tu sesión e inténtalo nuevamente.' }) })
    return () => { activo = false }
  }, [id, clave, validandoSesion, usuario])

  if (validandoSesion || cargando) {
    return <main className="main-container"><p>Consultando la boleta en el servidor...</p></main>
  }
  if (!usuario) {
    return <main className="main-container"><h1>Inicia sesión para consultar la boleta</h1><Link to="/login">Iniciar sesión</Link></main>
  }
  if (!boleta) {
    return <main className="main-container"><h1>No se pudo mostrar la boleta</h1><p role="alert">{error}</p><Link to="/productos">Volver al catálogo</Link></main>
  }

  const detalles = (Array.isArray(boleta.detalles) ? boleta.detalles : []).map(detalleVisual)
  const cantidad = detalles.reduce((total, item) => total + item.cantidad, 0)

  return (
    <main className="main-container">
      <span className="section-tag">COMPRAS</span>
      <h1 className="main-section-title">¡Compra registrada!</h1>
      <PasosCompra actual={4} />
      <div className="checkout-card">
        <p className="form-mensaje exito" role="status">
          ¡Tu compra se ha registrado exitosamente! Puedes consultar los detalles de tu pedido en el comprobante que aparece a continuación.
        </p>
        <p className="text-muted small">Compra de demostración. No se han realizado cargos bancarios.</p>
        <p style={{ margin: '1.5rem 0 1rem' }}>N° de boleta: <strong>BOL-{boleta.id}</strong></p>
        <div className="mini-lista-productos">
          {detalles.map((item) => (
            <div className="resumen-linea" key={item.codigo}>
              <span>{item.nombre} × {item.cantidad}</span>
              <span>{formatearPrecio(item.precio * item.cantidad)}</span>
            </div>
          ))}
        </div>
        <hr className="resumen-divisor" />
        <ResumenPedido
          cantidad={cantidad}
          subtotal={Number(boleta.subtotal) || 0}
          descuento={Number(boleta.descuentoAplicado) || 0}
          envio={Number(boleta.costoEnvio) || 0}
        />
        <p style={{ margin: '0.8rem 0' }}><strong>Total confirmado por el servidor:</strong> {formatearPrecio(boleta.total)}</p>
        <p>Entrega: {boleta.tipoEntrega === 'express' ? 'Despacho express' : 'Despacho estándar'}</p>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/productos" className="btn-primario">Seguir comprando</Link>
          <Link to="/" className="btn-secundario">Volver al inicio</Link>
        </div>
      </div>
    </main>
  )
}
