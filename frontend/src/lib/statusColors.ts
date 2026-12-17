import type { AuditStatus } from '@/types/property'

export const AUDIT_STATUS_COLORS: Record<AuditStatus, string> = {
  Matched: '#0D9488',
  'Under-assessed': '#E11D48',
  'Over-assessed': '#D97706',
  'Missing data': '#475569',
}
