import axios from 'axios'
import {
  obtenerTokenSesion,
  actualizarSesionConRespuestaAuth,
  limpiarSesionLocal,
} from '../context/AuthContext'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let promesaRefresh = null

async function solicitarRefreshToken() {
  if (!promesaRefresh) {
    promesaRefresh = axios
      .post(
        'http://localhost:8080/api/auth/refresh',
        {},
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        }
      )
      .then(({ data }) => {
        if (data?.token) {
          actualizarSesionConRespuestaAuth(data)
        }
        return data?.token ?? null
      })
      .catch((err) => {
        limpiarSesionLocal()
        throw err
      })
      .finally(() => {
        promesaRefresh = null
      })
  }
  return promesaRefresh
}

api.interceptors.request.use((config) => {
  const token = obtenerTokenSesion()
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config
    const status = error?.response?.status
    const url = originalRequest?.url ?? ''

    const esRutaAuth =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/logout')

    if (status === 401 && originalRequest && !originalRequest._retry && !esRutaAuth) {
      originalRequest._retry = true
      try {
        const nuevoToken = await solicitarRefreshToken()
        if (nuevoToken) {
          originalRequest.headers = originalRequest.headers ?? {}
          originalRequest.headers.Authorization = `Bearer ${nuevoToken}`
          return api(originalRequest)
        }
      } catch {
        // Si el refresh token expiró o fue revocado, se deja propagar el 401
      }
    }

    return Promise.reject(error)
  }
)

export default api