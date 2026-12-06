import { AlertTriangle, ArrowDownRight, CheckCircle2, HelpCircle } from 'lucide-react'

import { cn } from '@/lib/utils'
import type { AuditPriority, AuditStatus, VerificationStatus } from '@/types/property'

export const AUDIT_STATUS_COLORS: Record<AuditStatus, string> = {
  Matched: '#0D9488',
  'Under-assessed': '#E11D48',
  'Over-assessed': '#D97706',
  'Missing data': '#475569',
}

const STATUS_META: Record<
  AuditStatus,
  {
    label: string
    classes: string
    Icon: typeof CheckCircle2
  }
> = {
  Matched: {
    label: 'Matched',
    classes: 'border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0F766E]',
    Icon: CheckCircle2,
  },
  'Under-assessed': {
    label: 'Under-assessed',
    classes: 'border-[#E11D48]/30 bg-[#E11D48]/10 text-[#BE123C]',
    Icon: AlertTriangle,
  },
  'Over-assessed': {
    label: 'Over-assessed',
    classes: 'border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309]',
    Icon: ArrowDownRight,
  },
  'Missing data': {
    label: 'Missing data',
    classes: 'border-[#475569]/30 bg-[#475569]/10 text-[#334155]',
    Icon: HelpCircle,
  },
}

interface AuditStatusBadgeProps {
  status: AuditStatus | string
  className?: string
}

export function AuditStatusBadge({ status, className }: AuditStatusBadgeProps) {
  const meta =
    STATUS_META[status as AuditStatus] ?? STATUS_META['Missing data']
  const { Icon } = meta

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        meta.classes,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}

const PRIORITY_STYLES: Record<AuditPriority, string> = {
  High: 'border-[#E11D48]/30 bg-[#E11D48]/10 text-[#BE123C]',
  Medium: 'border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309]',
  Low: 'border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0F766E]',
  'Needs Verification': 'border-[#475569]/30 bg-[#475569]/10 text-[#334155]',
  None: 'border-slate-200 bg-slate-100 text-slate-600',
}

export function AuditPriorityBadge({
  priority,
  className,
}: {
  priority: AuditPriority | string
  className?: string
}) {
  const style =
    PRIORITY_STYLES[priority as AuditPriority] ?? PRIORITY_STYLES['Needs Verification']
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
        style,
        className
      )}
    >
      {priority}
    </span>
  )
}

const VERIFICATION_STYLES: Record<VerificationStatus, string> = {
  Unreviewed: 'border-slate-200 bg-slate-100 text-slate-600',
  Verified: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  Disputed: 'border-rose-300 bg-rose-50 text-rose-800',
  Resolved: 'border-indigo-300 bg-indigo-50 text-indigo-800',
}

export function VerificationBadge({
  status,
  className,
}: {
  status: VerificationStatus | string
  className?: string
}) {
  const style =
    VERIFICATION_STYLES[status as VerificationStatus] ?? VERIFICATION_STYLES.Unreviewed
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold',
        style,
        className
      )}
    >
      {status}
    </span>
  )
}
