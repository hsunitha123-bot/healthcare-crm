import axios, { type AxiosInstance, type InternalAxiosRequestConfig, type AxiosResponse } from "axios"

export const apiClient: AxiosInstance = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api", timeout: 30000, headers: { "Content-Type": "application/json" } })

const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true"

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // In demo mode, prefer the demo_token; otherwise use the standard token.
  const token = isDemoMode ? localStorage.getItem("demo_token") : localStorage.getItem("token")
  if (token && config.headers) config.headers.Authorization = `Bearer ${token}`
  return config
}, (error) => Promise.reject(error))

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    // Never force a page redirect from a transport-layer interceptor.
    // Let React Router / ProtectedRoute handle auth state transitions.
    if (error.response?.status === 401) {
      // In demo mode, ignore 401s so demo users aren't bounced by a missing backend.
      if (!isDemoMode) {
        localStorage.removeItem("token")
      }
    }
    return Promise.reject(error)
  },
)

export default apiClient
