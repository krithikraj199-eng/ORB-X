import axios from 'axios'

import type {
  AssessmentResultsResponse,
  AssessmentRunRequest,
  AuditResultsResponse,
  AuditVerificationPatchRequest,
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
} from '@/types/property'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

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
