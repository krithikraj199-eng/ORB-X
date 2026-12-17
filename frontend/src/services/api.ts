import axios, { AxiosHeaders } from 'axios'

import type {
  ActivityLogResponse,
  AssessmentResultsResponse,
  AssessmentRunRequest,
  AuditResultsResponse,
  AuditVerificationPatchRequest,
  AuthenticatedUser,
  CreateStaffUserPayload,
  DashboardSummaryResponse,
  DataHistoryResponse,
  DataUploadResponse,
  DataValidationResponse,
  GisPropertiesResponse,
  HealthResponse,
  PropertyDetail,
  PropertyListResponse,
  PropertyQueryParams,
  PropertySummary,
  StaffUserListResponse,
  StaffUserSummary,
  UpdateStaffUserPayload,
} from '@/types/property'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

let inMemoryCsrfToken: string | null = null
let unauthorizedListener: (() => void) | null = null

export function setInMemoryCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedListener = handler
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)civic_atlas_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = inMemoryCsrfToken || readCsrfCookie()
    if (csrf) {
      const headers = AxiosHeaders.from(config.headers)
      headers.set('X-CSRF-Token', csrf)
      config.headers = headers
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = String(error?.config?.url ?? '')
    if (
      status === 401 &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/me') &&
      unauthorizedListener
    ) {
      unauthorizedListener()
    }
    return Promise.reject(error)
  }
)

export async function fetchCurrentUser(): Promise<AuthenticatedUser> {
  const { data } = await apiClient.get<AuthenticatedUser>('/auth/me')
  inMemoryCsrfToken = data.csrf_token
  return data
}

export async function loginStaff(
  identifier: string,
  password: string
): Promise<AuthenticatedUser> {
  const { data } = await apiClient.post<AuthenticatedUser>('/auth/login', {
    identifier,
    password,
  })
  inMemoryCsrfToken = data.csrf_token
  return data
}

export async function logoutStaff(): Promise<void> {
  try {
    await apiClient.post('/auth/logout')
  } finally {
    inMemoryCsrfToken = null
  }
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  const { data } = await apiClient.post<{ success: boolean; message: string }>(
    '/auth/change-password',
    {
      current_password: currentPassword,
      new_password: newPassword,
    }
  )
  return data
}

export async function fetchStaffUsers(): Promise<StaffUserListResponse> {
  const { data } = await apiClient.get<StaffUserListResponse>('/admin/users')
  return data
}

export async function createStaffUser(
  payload: CreateStaffUserPayload
): Promise<StaffUserSummary> {
  const { data } = await apiClient.post<StaffUserSummary>('/admin/users', payload)
  return data
}

export async function updateStaffUser(
  userId: number,
  payload: UpdateStaffUserPayload
): Promise<StaffUserSummary> {
  const { data } = await apiClient.patch<StaffUserSummary>(`/admin/users/${userId}`, payload)
  return data
}

export async function fetchActivityLogs(
  params: { action?: string; result?: string; page?: number; page_size?: number } = {}
): Promise<ActivityLogResponse> {
  const { data } = await apiClient.get<ActivityLogResponse>('/admin/activity-logs', {
    params,
  })
  return data
}

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health')
  return data
}

export async function fetchProperties(
  params: PropertyQueryParams = {}
): Promise<PropertyListResponse> {
  const { data } = await apiClient.get<PropertyListResponse>('/properties', {
    params,
  })
  return data
}

export async function fetchPropertyDetail(
  propertyId: string
): Promise<PropertyDetail> {
  const { data } = await apiClient.get<PropertyDetail>(
    `/properties/${encodeURIComponent(propertyId)}`
  )
  return data
}

export async function fetchDashboardSummary(): Promise<DashboardSummaryResponse> {
  const { data } = await apiClient.get<DashboardSummaryResponse>('/dashboard/summary')
  return data
}

export async function fetchGisProperties(
  params: Omit<PropertyQueryParams, 'page' | 'page_size' | 'sort_by' | 'sort_dir'> = {}
): Promise<GisPropertiesResponse> {
  const { data } = await apiClient.get<GisPropertiesResponse>('/gis/properties', {
    params,
  })
  return data
}

export async function fetchAssessmentResults(
  params: Pick<PropertyQueryParams, 'ward' | 'property_type' | 'audit_status' | 'page' | 'page_size'> = {}
): Promise<AssessmentResultsResponse> {
  const { data } = await apiClient.get<AssessmentResultsResponse>('/assessment/results', {
    params,
  })
  return data
}

export async function runAssessmentEngine(
  payload: AssessmentRunRequest
): Promise<AssessmentResultsResponse> {
  const { data } = await apiClient.post<AssessmentResultsResponse>('/assessment/run', payload)
  return data
}

export async function fetchAuditResults(
  params: PropertyQueryParams = {}
): Promise<AuditResultsResponse> {
  const { data } = await apiClient.get<AuditResultsResponse>('/audit/results', {
    params,
  })
  return data
}

export async function updateAuditVerification(
  auditId: number,
  payload: AuditVerificationPatchRequest
): Promise<PropertySummary> {
  const { data } = await apiClient.patch<PropertySummary>(
    `/audit/${auditId}/verification`,
    payload
  )
  return data
}

export function buildAuditExportUrl(params: PropertyQueryParams = {}): string {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      searchParams.set(key, String(value))
    }
  })
  const query = searchParams.toString()
  return `${API_BASE_URL}/audit/export${query ? `?${query}` : ''}`
}

export async function validateDatasetCsv(
  file: File,
  tolerancePercentage = 5.0
): Promise<DataValidationResponse> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<DataValidationResponse>(
    `/data/validate?tolerance_percentage=${encodeURIComponent(tolerancePercentage)}`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  )
  return data
}

export async function uploadDatasetCsv(
  file: File,
  tolerancePercentage = 5.0
): Promise<DataUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<DataUploadResponse>(
    `/data/upload?tolerance_percentage=${encodeURIComponent(tolerancePercentage)}`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  )
  return data
}

export async function fetchDataHistory(): Promise<DataHistoryResponse> {
  const { data } = await apiClient.get<DataHistoryResponse>('/data/history')
  return data
}
