import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FormField from '../../components/FormField'
import RegionComuna from '../../components/RegionComuna'
import ResumenPedido from '../../components/ResumenPedido'
import PasosCompra from '../../components/PasosCompra'
import { useAuth } from '../../context/AuthContext'
import { useCarrito } from '../../context/CarritoContext'
import { opcionesEntrega } from '../../data/entregas'
import { crearBoleta } from '../../services/boletaService'
import { formatearPrecio } from '../../utils/formato'
import { procesarPago } from '../../utils/pedidos'
import { calcularDescuento } from '../../utils/precios'
import { validarDatosCheckout, validarTarjeta } from '../../utils/validacionesCheckout'

const METODOS_PAGO = [
  { id: 'webpay', icono: '💳', nombre: 'Webpay' },
  { id: 'tarjeta', icono: '🏦', nombre: 'Tarjeta crédito/débito' },
  { id: 'puntos', icono: '⭐', nombre: 'Puntos LevelUp' },
]

export default function Checkout() {
  const navegar = useNavigate()
  const { usuario, esCliente, esAdmin, validandoSesion } = useAuth()
  const { carrito, subtotal, cantidadTotal, vaciar, sincronizar } = useCarrito()

  const [valores, setValores] = useState({
    nombre: usuario?.nombre ?? '',
    apellidos: usuario?.apellidos ?? '',
    correo: usuario?.correo ?? '',
    telefono: '',
    region: usuario?.region ?? '',
    comuna: usuario?.comuna ?? '',
    direccion: usuario?.direccion ?? '',
  })
  const [entrega, setEntrega] = useState(opcionesEntrega[0].id)
  const [metodoPago, setMetodoPago] = useState('webpay')
  const [tarjeta, setTarjeta] = useState({ numero: '', vencimiento: '', cvv: '' })
  const [acepta, setAcepta] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void sincronizar()
  }, [sincronizar])

  // Si la sesión se restaura tras un refresh, precargar sus datos reales.
  useEffect(() => {
    if (!usuario) return
    setValores((previos) => ({
      ...previos,
      nombre: previos.nombre || usuario.nombre || '',
      apellidos: previos.apellidos || usuario.apellidos || '',
      correo: usuario.correo || '',
    }))
  }, [usuario])

  const cambiarCampo = (campo, valor) => setValores((previos) => ({ ...previos, [campo]: valor }))
  const manejarCambio = (evento) => cambiarCampo(evento.target.name, evento.target.value)
  const manejarCambioTarjeta = (evento) => {
    const { name, value } = evento.target
    setTarjeta((previos) => ({ ...previos, [name]: value }))
  }

  const opcionEntrega = opcionesEntrega.find((opcion) => opcion.id === entrega) ?? opcionesEntrega[0]
  // El descuento depende de la cuenta autenticada, NO de un correo escrito en el formulario.
  const descuento = usuario?.descuentoDuoc ? calcularDescuento(subtotal, usuario.correo) : 0

  const manejarEnvio = async (evento) => {
    evento.preventDefault()
    if (procesando) return
    setError('')
    if (!usuario || (!esCliente && !esAdmin)) {
      setError('Debes iniciar sesión con una cuenta CLIENTE o ADMINISTRADOR para comprar.')
      return
    }
    if (carrito.length === 0) {
      setError('Tu carrito está vacío.')
      return
    }

    const errorDatos = validarDatosCheckout({ ...valores, correo: usuario.correo })
    if (errorDatos) { setError(errorDatos); return }
    if (metodoPago === 'tarjeta') {
      const errorTarjeta = validarTarjeta(tarjeta)
      if (errorTarjeta) { setError(errorTarjeta); return }
    }
    if (!acepta) { setError('Debes aceptar los términos y condiciones.'); return }

    setProcesando(true)
    try {
      // Esta es una DEMOSTRACIÓN de pago, no un cobro bancario real.
      const pagoSimulado = await procesarPago({
        metodoPago,
        tarjeta: metodoPago === 'tarjeta' ? tarjeta : null,
      })
      if (!pagoSimulado.exito) {
        navegar('/compra/fallida', { state: { motivo: pagoSimulado.motivo } })
        return
      }

      // ÚNICA operación que confirma la compra y reduce stock: transacción Spring Boot.
      const boleta = await crearBoleta({
        tipoEntrega: opcionEntrega.id,
        detalles: carrito.map(({ codigo, cantidad }) => ({ codigo, cantidad })),
      })

      vaciar()
      navegar(`/compra/exitosa/${boleta.id}`, { replace: true })
    } catch (errorCompra) {
      const estado = errorCompra?.response?.status
      const mensajeServidor = errorCompra?.response?.data?.detail ||
        errorCompra?.response?.data?.message
      if (estado === 401) {
        setError('Tu sesión expiró. Inicia sesión nuevamente antes de comprar.')
      } else if (estado === 403) {
        setError('Tu usuario no tiene permiso para realizar compras.')
      } else if (estado === 400 || estado === 409) {
        setError(mensajeServidor || 'Hay un problema con el stock o los datos de tu compra. Revisa el carrito.')
        void sincronizar()
      } else if (!errorCompra?.response) {
        setError('No pudimos confirmar la compra con el servidor. El carrito se conserva. Si hubo una interrupción, verifica tus boletas antes de reintentar.')
      } else {
        setError('No se pudo confirmar la boleta. Revisa tus boletas antes de volver a intentar la compra.')
      }
    } finally {
      setProcesando(false)
    }
  }

  if (validandoSesion) {
    return <main className="main-container"><p>Validando tu sesión...</p></main>
  }

  if (!usuario) {
    return <main className="main-container"><h1 className="main-section-title">Inicia sesión para comprar</h1><p>Tu carrito permanecerá guardado.</p><Link to="/login" className="btn-primario">Ir al login</Link></main>
  }

  if (!esCliente && !esAdmin) {
    return <main className="main-container"><h1 className="main-section-title">Compra no disponible</h1><p>El rol VENDEDOR solo puede consultar el catálogo y las boletas.</p><Link to="/productos" className="btn-primario">Volver al catálogo</Link></main>
  }

  if (carrito.length === 0) {
    return (
      <main className="main-container">
        <span className="section-tag">COMPRAS</span>
        <h1 className="main-section-title">Finalizar compra</h1>
        <div className="checkout-card">
          <p style={{ marginBottom: '1.5rem' }}>No tienes productos en el carrito.</p>
          <Link to="/productos" className="btn-primario">Ver productos</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="main-container">
      <nav className="breadcrumb" aria-label="Ruta de navegación">
        <Link to="/">Home</Link>
        <span style={{ margin: '0 0.4rem' }}>/</span>
        <Link to="/carrito">Carrito</Link>
        <span style={{ margin: '0 0.4rem' }}>/</span>
        <span className="actual">Checkout</span>
      </nav>

      <span className="section-tag">COMPRAS</span>
      <h1 className="main-section-title">Finalizar compra</h1>

      <PasosCompra actual={2} />

      <div className="carrito-layout">
        <section aria-label="Datos de envío y pago">
          <form id="checkout-form" className="checkout-secciones" onSubmit={manejarEnvio}>
            {error && <p role="alert" className="form-mensaje error">{error}</p>}
            <div className="checkout-card">
              <h2><span className="numero-seccion">1</span> Datos de envío</h2>

              <div className="campo-grupo">
                <FormField id="nombre" label="Nombre" obligatorio type="text" placeholder="Ej: Javiera"
                  maxLength={50} value={valores.nombre} onChange={manejarCambio} />
                <FormField id="apellidos" label="Apellidos" obligatorio type="text" placeholder="Ej: Soto Reyes"
                  maxLength={100} value={valores.apellidos} onChange={manejarCambio} />
              </div>

              <div className="campo-grupo">
                <FormField id="correo" label="Correo electrónico" obligatorio
                  ayuda="Correo de tu cuenta. El descuento DUOC se verifica en el servidor."
                  type="email" placeholder="nombre@duoc.cl" maxLength={100} readOnly
                  value={usuario.correo} onChange={manejarCambio} />
                <FormField id="telefono" label="Teléfono" type="tel" placeholder="+56 9 1234 5678"
                  value={valores.telefono} onChange={manejarCambio} />
              </div>

              <div className="campo-grupo">
                <RegionComuna region={valores.region} comuna={valores.comuna} onChange={cambiarCampo} />
              </div>

              <div className="campo-grupo una-columna">
                <FormField id="direccion" label="Dirección" obligatorio type="text"
                  placeholder="Calle, número, depto/casa" maxLength={300}
                  value={valores.direccion} onChange={manejarCambio} />
              </div>
            </div>

            <div className="checkout-card">
              <h2><span className="numero-seccion">2</span> Opciones de entrega</h2>
              <div className="metodos-pago-opciones">
                {opcionesEntrega.map((opcion) => (
                  <div className="metodo-pago-opcion" key={opcion.id}>
                    <input
                      type="radio"
                      id={`entrega-${opcion.id}`}
                      name="entrega"
                      checked={entrega === opcion.id}
                      onChange={() => setEntrega(opcion.id)}
                    />
                    <label htmlFor={`entrega-${opcion.id}`}>
                      <span className="icono-pago">🚚</span>
                      {opcion.nombre}
                      <small>{opcion.detalle} · {formatearPrecio(opcion.costo)}</small>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="checkout-card">
              <h2><span className="numero-seccion">3</span> Método de pago</h2>
              <div className="metodos-pago-opciones">
                {METODOS_PAGO.map((metodo) => (
                  <div className="metodo-pago-opcion" key={metodo.id}>
                    <input
                      type="radio"
                      id={`pago-${metodo.id}`}
                      name="metodo-pago"
                      checked={metodoPago === metodo.id}
                      onChange={() => setMetodoPago(metodo.id)}
                    />
                    <label htmlFor={`pago-${metodo.id}`}>
                      <span className="icono-pago">{metodo.icono}</span>
                      {metodo.nombre}
                    </label>
                  </div>
                ))}
              </div>

              {metodoPago === 'tarjeta' && (
                <div className="datos-tarjeta">
                  <p>Solo para demostración: utiliza números ficticios. No ingreses datos de una tarjeta real.</p>
                  <div className="campo-grupo una-columna">
                    <FormField id="numero" label="Número de tarjeta" obligatorio type="text"
                      placeholder="0000 0000 0000 0000" maxLength={19}
                      value={tarjeta.numero} onChange={manejarCambioTarjeta} />
                  </div>
                  <div className="campo-grupo">
                    <FormField id="vencimiento" label="Vencimiento" obligatorio type="text"
                      placeholder="MM/AA" maxLength={5}
                      value={tarjeta.vencimiento} onChange={manejarCambioTarjeta} />
                    <FormField id="cvv" label="CVV" obligatorio type="text"
                      placeholder="123" maxLength={4}
                      value={tarjeta.cvv} onChange={manejarCambioTarjeta} />
                  </div>
                </div>
              )}

              <label className="campo-checkbox">
                <input
                  type="checkbox"
                  id="terminos"
                  name="terminos"
                  required
                  checked={acepta}
                  onChange={(evento) => setAcepta(evento.target.checked)}
                />
                <span>
                  He leído y acepto los términos y condiciones y la política de privacidad{' '}
                  <span className="obligatorio">*</span>
                </span>
              </label>
            </div>
          </form>
        </section>

        <aside className="resumen-panel" aria-label="Resumen de compra">
          <h2>Resumen del pedido</h2>

          <div className="mini-lista-productos">
            {carrito.map((item) => (
              <div className="mini-item" key={item.codigo}>
                <img className="mini-item-img" style={{ objectFit: 'cover' }} src={item.imagen} alt={item.nombre} />
                <div className="mini-item-info">
                  <h4>{item.nombre}</h4>
                  <span>Cantidad: {item.cantidad}</span>
                </div>
                <div className="mini-item-precio">{formatearPrecio(item.precio * item.cantidad)}</div>
              </div>
            ))}
          </div>

          <hr className="resumen-divisor" />

          <ResumenPedido
            cantidad={cantidadTotal}
            subtotal={subtotal}
            descuento={descuento}
            envio={opcionEntrega.costo}
          />

          <p style={{ fontSize: '0.85rem', margin: '0.8rem 0' }}>
            Entorno de demostración: no se efectúan cobros bancarios. El total definitivo lo calcula Spring Boot.
          </p>
          <button type="submit" form="checkout-form" className="btn-primario btn-pagar" disabled={procesando}>
            {procesando ? 'Confirmando...' : 'Confirmar compra de prueba'}
          </button>

          <div className="metodos-pago">
            <span className="metodo-pago-tag">WEBPAY</span>
            <span className="metodo-pago-tag">VISA</span>
            <span className="metodo-pago-tag">MASTERCARD</span>
            <span className="metodo-pago-tag">PUNTOS LEVELUP</span>
          </div>
        </aside>
      </div>
    </main>
  )
}