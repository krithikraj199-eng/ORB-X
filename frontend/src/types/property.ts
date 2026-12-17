export type AuditStatus =
  | 'Matched'
  | 'Under-assessed'
  | 'Over-assessed'
  | 'Missing data'

export type AuditPriority =
  | 'High'
  | 'Medium'
  | 'Low'
  | 'Needs Verification'
  | 'None'

export type VerificationStatus =
  | 'Unreviewed'
  | 'Verified'
  | 'Disputed'
  | 'Resolved'

export interface HealthResponse {
  status: string
  service: string
  version: string
  database_connected: boolean
  property_count: number
  total_wards: number
  gis_valid_count: number
  is_demonstration_data: boolean
  assessment_engine_mode: string
  engine_version: string
  methodology_version: string
  currency: string
  assessment_year: number
}

export interface PropertySummary {
  id: number
  audit_id: number | null
  property_id: string
  ward_no: number | null
  property_type: string | null
  latitude: number | null
  longitude: number | null
  gis_valid: boolean
  area_sqft: number | null
  built_up_area_sqft: number | null
  land_area_sqft: number | null
  construction_type: string | null
  building_age: number | null
  assessment_year: number | null
  usage_type: string | null
  recorded_tax: number | null
  missing_data_flag: boolean
  tax_rate: number | null
  construction_multiplier: number | null
  depreciation_percentage: number | null
  estimated_tax: number | null
  tax_difference: number | null
  discrepancy_percentage: number | null
  audit_status: AuditStatus
  audit_reason: string
  audit_priority: AuditPriority
  verification_status: VerificationStatus
  assessor_notes: string | null
}

export interface PropertyDetail extends PropertySummary {
  verified_by: string | null
  verified_at: string | null
  engine_version: string | null
  computed_at: string | null
}

export interface PropertyListResponse {
  items: PropertySummary[]
  total: number
  page: number
  page_size: number
  total_pages: number
  wards: number[]
  property_types: string[]
  audit_statuses: AuditStatus[]
  audit_priorities: AuditPriority[]
  currency: string
  assessment_year: number
}

export interface PropertyQueryParams {
  search?: string
  ward?: string
  property_type?: string
  audit_status?: string
  audit_priority?: string
  verification_status?: string
  gis_valid?: boolean
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  page?: number
  page_size?: number
}

export interface PropertyTypeBreakdown {
  property_type: string
  total: number
  assessable: number
  under_assessed: number
  over_assessed: number
  matched: number
  missing_data: number
  recorded_tax_sum: number
  estimated_tax_sum: number
  potential_additional_tax: number
}

export interface WardBreakdown {
  ward_no: number
  total: number
  assessable: number
  under_assessed: number
  over_assessed: number
  matched: number
  missing_data: number
  recorded_tax_sum: number
  estimated_tax_sum: number
  potential_additional_tax: number
}

export interface TaxConfig {
  base_rates: Record<string, number>
  construction_multipliers: Record<string, number>
  annual_depreciation: number
  maximum_depreciation: number
}

export interface AssessmentRunMetadata {
  run_id: string
  assessment_year: number | null
  applied_config: TaxConfig
  tolerance_percentage: number
  engine_version: string
  methodology_version: string
  total_properties: number
  assessable_count: number
  missing_data_count: number
  recorded_tax_sum: number
  estimated_tax_sum: number
  net_tax_difference: number
  potential_additional_tax: number
  run_timestamp: string
}

export interface DashboardSummaryResponse {
  total_properties: number
  total_wards: number
  assessable_count: number
  missing_data_count: number
  discrepancy_flag_count: number
  matched_count: number
  under_assessed_count: number
  over_assessed_count: number
  gis_valid_count: number
  gis_invalid_count: number
  recorded_tax_sum: number
  assessable_recorded_tax_sum: number
  estimated_tax_sum: number
  comparable_estimated_tax_sum?: number
  missing_recorded_estimated_tax_sum?: number
  net_tax_difference: number
  assessable_net_tax_difference: number
  potential_additional_tax: number
  over_assessed_excess_tax: number
  status_counts: Record<AuditStatus, number>
  priority_counts: Record<AuditPriority, number>
  property_type_breakdown: PropertyTypeBreakdown[]
  ward_breakdown: WardBreakdown[]
  latest_run: AssessmentRunMetadata | null
  currency: string
  demonstration_notice: string
}

export interface GisPropertyMarker {
  property_id: string
  ward_no: number | null
  property_type: string | null
  construction_type: string | null
  usage_type: string | null
  latitude: number
  longitude: number
  built_up_area_sqft: number | null
  building_age: number | null
  recorded_tax: number | null
  estimated_tax: number | null
  tax_difference: number | null
  discrepancy_percentage: number | null
  audit_status: AuditStatus
  audit_priority: AuditPriority
  audit_reason: string
  verification_status: VerificationStatus
}

export interface GisPropertiesResponse {
  items: GisPropertyMarker[]
  total_valid_markers: number
  excluded_invalid_gis_count: number
  wards: number[]
  property_types: string[]
  bounds: {
    min_lat: number
    max_lat: number
    min_lon: number
    max_lon: number
  } | null
  demonstration_notice: string
}

export interface AssessmentResultsResponse {
  latest_run: AssessmentRunMetadata | null
  tax_config: TaxConfig
  items: PropertySummary[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface AssessmentRunRequest {
  tolerance_percentage: number
  config_override?: Partial<TaxConfig>
}

export interface AuditResultsResponse {
  items: PropertySummary[]
  total: number
  page: number
  page_size: number
  total_pages: number
  status_counts: Record<AuditStatus, number>
  priority_counts: Record<AuditPriority, number>
  verification_counts: Record<VerificationStatus, number>
}

export interface AuditVerificationPatchRequest {
  verification_status: VerificationStatus
  assessor_notes?: string | null
  verified_by?: string | null
}

export interface DataValidationResponse {
  valid: boolean
  filename: string
  total_rows: number
  unique_rows_after_dedup: number
  duplicate_rows_removed: number
  duplicate_property_ids: string[]
  blank_property_id_count: number
  missing_required_columns: string[]
  missing_optional_columns: string[]
  numeric_coercion_warnings: Record<string, number>
  invalid_gis_count: number
  missing_data_count: number
  assessable_count: number
  unknown_property_types: string[]
  unknown_construction_types: string[]
  errors: string[]
  warnings: string[]
  summary_preview: DashboardSummaryResponse | null
}

export interface DatasetImportRecord {
  id: number
  filename: string
  source_type: string
  total_rows: number
  accepted_rows: number
  duplicate_rows_removed: number
  invalid_gis_count: number
  missing_data_count: number
  status: string
  summary_note: string | null
  is_demonstration_data: boolean
  imported_at: string
}

export interface DataUploadResponse {
  success: boolean
  import_record: DatasetImportRecord
  validation: DataValidationResponse
  latest_run: AssessmentRunMetadata
  summary: DashboardSummaryResponse
}

export interface DataHistoryResponse {
  items: DatasetImportRecord[]
}

export type StaffRole = 'Administrator' | 'Municipal Assessor' | 'Auditor / Viewer'

export interface AuthenticatedUser {
  id: number
  username: string
  email: string
  full_name: string
  role: StaffRole
  is_active: boolean
  csrf_token: string
  permissions: string[]
  session_expires_at: string | null
  last_login_at: string | null
}

export interface StaffUserSummary {
  id: number
  username: string
  email: string
  full_name: string
  role: StaffRole
  is_active: boolean
  created_at: string
  last_login_at: string | null
}

export interface StaffUserListResponse {
  items: StaffUserSummary[]
}

export interface CreateStaffUserPayload {
  username: string
  email: string
  full_name: string
  role: StaffRole
  password: string
}

export interface UpdateStaffUserPayload {
  full_name?: string
  role?: StaffRole
  is_active?: boolean
  reset_password?: string
}

export interface ActivityLogEntry {
  id: number
  user_id: number | null
  username: string
  role: string | null
  action: string
  resource_type: string | null
  resource_id: string | null
  result: string
  detail: string | null
  ip_address: string | null
  created_at: string
}

export interface ActivityLogResponse {
  total: number
  page: number
  page_size: number
  items: ActivityLogEntry[]
}
