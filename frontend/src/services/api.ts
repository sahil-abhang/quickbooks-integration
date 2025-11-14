import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add company ID to requests
api.interceptors.request.use((config) => {
  const companyId = localStorage.getItem('companyId')
  if (companyId) {
    config.headers['x-company-id'] = companyId
  }
  return config
})

export interface Report {
  id: number
  companyId: string
  reportType: string
  reportDate: string
  createdAt: string
}

export interface ReportData {
  id: number
  companyId: string
  reportType: string
  reportDate: string
  data: any
  createdAt: string
}

export interface SyncResponse {
  success: boolean
  message: string
  data: {
    run_id: string
  }
}

export const reportsApi = {
  sync: async (): Promise<SyncResponse> => {
    const response = await api.post<SyncResponse>('/reports/sync')
    return response.data
  },
  
  list: async (type?: string): Promise<Report[]> => {
    const params = type ? { type } : {}
    const response = await api.get<{ success: boolean; data: Report[] }>('/reports', { params })
    return response.data.data
  },
  
  get: async (type: string, date?: string): Promise<ReportData> => {
    const params = date ? { date } : {}
    const response = await api.get<{ success: boolean; data: ReportData }>(`/reports/${type}`, { params })
    return response.data.data
  },
}

