import axios from 'axios'
import {
  obtenerTokenSesion,
  actualizarSesionConRespuestaAuth,
  limpiarSesionLocal,
} from './sessionStore'

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

const esRutaAuth = (url = '') =>
  ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']
    .some((ruta) => url.includes(ruta))

let promesaRefresh = null

// Un único refresh para peticiones simultáneas y para StrictMode de React.
export function renovarSesion() {
  if (!promesaRefresh) {
    promesaRefresh = axios.post(`${API_BASE_URL}/auth/refresh`, {}, {
      withCredentials: true,
    }).then(({ data }) => {
      actualizarSesionConRespuestaAuth(data)
      return data
    }).catch((error) => {
      limpiarSesionLocal()
      throw error
    }).finally(() => {
      promesaRefresh = null
    })
  }
  return promesaRefresh
}

api.interceptors.request.use((config) => {
  config.headers = config.headers ?? {}
  if (esRutaAuth(config.url)) {
    delete config.headers.Authorization
    return config
  }

  const token = obtenerTokenSesion()
  if (token) config.headers.Authorization = `Bearer ${token}`
  else delete config.headers.Authorization
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config
    if (error?.response?.status === 401 && original && !original._retry && !esRutaAuth(original.url)) {
      original._retry = true
      try {
        const datos = await renovarSesion()
        original.headers.Authorization = `Bearer ${datos.token}`
        return api(original)
      } catch {
        // La sesión ya fue limpiada; entregar el error al componente.
      }
    }
    return Promise.reject(error)
  }
)

export default api
