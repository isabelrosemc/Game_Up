import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { listarProductos } from '../services/catalogoService'
import { precioConOferta } from '../utils/productos'

const CLAVE_CARRITO = 'levelup_carrito'
const CarritoContext = createContext(null)

function leerCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO))
    return Array.isArray(guardado) ? guardado : []
  } catch {
    return []
  }
}

function actualizarConCatalogo(carrito, catalogo) {
  return carrito.flatMap((item) => {
    const producto = catalogo.find((p) => p.codigo === item.codigo)
    const stock = Number(producto?.stock)
    if (!producto || !Number.isFinite(stock) || stock < 1) return []
    const cantidad = Math.min(Math.max(1, Number(item.cantidad) || 1), stock)
    return [{ ...producto, precio: precioConOferta(producto), cantidad }]
  })
}

export function CarritoProvider({ children }) {
  // El almacenamiento local guarda solo una copia de la selección; no es el inventario real.
  const [carrito, setCarrito] = useState(leerCarrito)
  const version = useRef(0)

  useEffect(() => {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito))
  }, [carrito])

  const sincronizar = useCallback(async () => {
    const versionInicio = version.current
    try {
      const catalogo = await listarProductos()
      if (versionInicio !== version.current) return false
      setCarrito((actual) => actualizarConCatalogo(actual, catalogo))
      return true
    } catch {
      // Si no hay backend, conservamos el carrito para que el usuario no pierda su selección.
      // Checkout bloqueará el éxito de la compra cuando POST /boletas falle.
      return false
    }
  }, [])

  const agregar = (producto, cantidad = 1) => {
    if (!producto?.codigo || Number(producto.stock) < 1) return
    version.current += 1
    setCarrito((actual) => {
      const limite = Number(producto.stock)
      const aumento = Math.max(1, Number(cantidad) || 1)
      const actualProducto = actual.find((item) => item.codigo === producto.codigo)
      const nuevo = {
        ...producto,
        precio: precioConOferta(producto),
        cantidad: Math.min((actualProducto?.cantidad ?? 0) + aumento, limite),
      }
      return actualProducto
        ? actual.map((item) => item.codigo === producto.codigo ? nuevo : item)
        : [...actual, nuevo]
    })
  }

  const cambiarCantidad = (codigo, cantidad) => {
    version.current += 1
    setCarrito((actual) => actual.map((item) => item.codigo === codigo
      ? { ...item, cantidad: Math.min(Math.max(Number(cantidad) || 1, 1), Number(item.stock) || 1) }
      : item,
    ))
  }

  const quitar = (codigo) => {
    version.current += 1
    setCarrito((actual) => actual.filter((item) => item.codigo !== codigo))
  }

  const vaciar = () => {
    version.current += 1
    setCarrito([])
  }

  const cantidadTotal = carrito.reduce((total, item) => total + item.cantidad, 0)
  const subtotal = carrito.reduce((total, item) => total + item.precio * item.cantidad, 0)

  return (
    <CarritoContext.Provider value={{ carrito, agregar, cambiarCantidad, quitar, vaciar, sincronizar, cantidadTotal, subtotal }}>
      {children}
    </CarritoContext.Provider>
  )
}

export function useCarrito() {
  const contexto = useContext(CarritoContext)
  if (!contexto) throw new Error('useCarrito debe usarse dentro de <CarritoProvider>')
  return contexto
}
