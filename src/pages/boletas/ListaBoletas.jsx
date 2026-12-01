import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { listarBoletas, listarMisBoletas } from '../../services/boletaService'
import { formatearPrecio } from '../../utils/formato'
import { mensajeErrorApi } from '../../utils/mensajeErrorApi'
import '../../styles/boletas.css'

export function mostrarFechaBoleta(fecha) {
  if (!fecha) return '—'
  const fechaValida = new Date(fecha)
  return Number.isNaN(fechaValida.getTime())
    ? String(fecha).replace('T', ' ')
    : new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' }).format(fechaValida)
}

// El listado del vendedor/admin se obtiene exclusivamente de /boletas.
// El historial del cliente se obtiene exclusivamente de /boletas/mias.
export default function ListaBoletas({ propias = false }) {
  const { usuario, esCliente, esAdmin, esVendedor, validandoSesion } = useAuth()
  const autorizado = propias ? Boolean(usuario && (esCliente || esAdmin)) : Boolean(esAdmin || esVendedor)
  const [boletas, setBoletas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    if (validandoSesion || !autorizado) return
    let activo = true
    const cargar = propias ? listarMisBoletas : listarBoletas
    cargar()
      .then((lista) => { if (activo) { setBoletas(lista); setError('') } })
      .catch((err) => { if (activo) { setBoletas([]); setError(mensajeErrorApi(err, 'No se pudieron consultar las boletas.')) } })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [autorizado, propias, recarga, validandoSesion])

  if (validandoSesion) return <main className="main-container"><p role="status">Validando sesión...</p></main>
  if (!autorizado) return (
    <main className="main-container">
      <h1>Acceso no autorizado</h1>
      <p>{usuario ? 'Tu cuenta no tiene permisos para consultar esta sección.' : 'Inicia sesión para consultar tus compras.'}</p>
      <Link to={usuario ? '/' : '/login'}>{usuario ? 'Volver a la tienda' : 'Iniciar sesión'}</Link>
    </main>
  )

  const ordenadas = [...boletas].sort((a, b) => Number(b.id) - Number(a.id))
  const enlaceBase = propias ? '/mis-compras' : '/admin/boletas'

  return (
    <section className="boletas-vista">
      <header className="boletas-cabecera">
        <div>
          <h1>{propias ? 'Mis compras' : 'Boletas registradas'}</h1>
          <p>{propias ? 'Consulta tus compras guardadas en la tienda.' : 'Consulta las compras registradas en el sistema. Acceso de solo lectura.'}</p>
        </div>
        <button type="button" className="boton" onClick={() => { setCargando(true); setRecarga((n) => n + 1) }} disabled={cargando}>
          Actualizar
        </button>
      </header>
      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      {cargando ? <p role="status">Consultando boletas en Spring Boot...</p> : (
        <div className="boletas-tabla-scroll">
          <table className="boletas-tabla">
            <thead>
              <tr>
                <th scope="col">Boleta</th>
                <th scope="col">Fecha</th>
                {!propias && <th scope="col">Cliente ID</th>}
                <th scope="col">Entrega</th>
                <th scope="col">Total</th>
                <th scope="col">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((boleta) => (
                <tr key={boleta.id}>
                  <td>BOL-{boleta.id}</td>
                  <td>{mostrarFechaBoleta(boleta.fecha)}</td>
                  {!propias && <td>{boleta.usuarioId ?? boleta.usuario?.id ?? '—'}</td>}
                  <td>{boleta.tipoEntrega === 'express' ? 'Express' : 'Estándar'}</td>
                  <td>{formatearPrecio(boleta.total)}</td>
                  <td><Link to={`${enlaceBase}/${boleta.id}`} className="boletas-enlace">Ver detalle</Link></td>
                </tr>
              ))}
              {ordenadas.length === 0 && (
                <tr><td colSpan={propias ? 5 : 6}>No hay boletas para mostrar.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
