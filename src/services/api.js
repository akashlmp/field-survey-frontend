import axios from 'axios'
import { getTodayISTDate } from '../utils/formatters'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
})

let onUnauthorizedCallback = null

export function registerUnauthorizedHandler(cb) {
  onUnauthorizedCallback = cb
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('fs_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = error?.config?.url || ''
    if (status === 401 && !url.includes('/api/auth/login') && onUnauthorizedCallback) {
      onUnauthorizedCallback()
    }
    return Promise.reject(error)
  },
)

export const authApi = {
  signup: (payload) => apiClient.post('/api/auth/signup', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/api/auth/login', payload).then((r) => r.data),
  me: () => apiClient.get('/api/auth/me').then((r) => r.data),
}

export const officerApi = {
  updateLocation: (payload) => apiClient.post('/api/officer/location', payload).then((r) => r.data),
  getActivity: (limit = 25) =>
    apiClient.get('/api/officer/activity', { params: { limit } }).then((r) => r.data),
  createSurvey: (payload) => apiClient.post('/api/surveys', payload).then((r) => r.data),
  getMySurveys: (params) => apiClient.get('/api/surveys/my', { params }).then((r) => r.data),
}

export const adminApi = {
  getStats: () => apiClient.get('/api/admin/stats').then((r) => r.data),
  getOfficers: (params) => apiClient.get('/api/admin/officers', { params }).then((r) => r.data),
  updateOfficerStatus: (officerId, payload) =>
    apiClient.patch(`/api/admin/officers/${officerId}/status`, payload).then((r) => r.data),
  getSurveys: (params) => apiClient.get('/api/admin/surveys', { params }).then((r) => r.data),
  exportSurveysCsv: async (params) => {
    const response = await apiClient.get('/api/admin/surveys/export', {
      params,
      responseType: 'blob',
    })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `field_surveys_${getTodayISTDate()}_IST.csv`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },
  getActivity: (params) => apiClient.get('/api/admin/activity', { params }).then((r) => r.data),
}
