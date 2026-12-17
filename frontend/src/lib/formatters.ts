export function formatInr(amount: number | null | undefined, decimals = 2): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—'
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount)
}

export function formatInrCompact(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—'
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—'
  }
  return new Intl.NumberFormat('en-IN').format(value)
}

export function formatPct(value: number | null | undefined, signed = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—'
  }
  const prefix = signed && value > 0 ? '+' : ''
  return `${prefix}${value.toFixed(2)}%`
}

export function formatDepreciationDecimalAsPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—'
  }
  return `${(value * 100).toFixed(1)}%`
}

export function formatSignedInr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—'
  }
  const prefix = amount > 0 ? '+' : ''
  return `${prefix}${formatInr(amount, 2)}`
}

export function formatEngineLabel(version: string | null | undefined): string {
  if (!version || version === 'member2-v2.0' || version === 'member2_live') {
    return 'Assessment Engine v2.0'
  }
  if (version === 'member2-v1.0') {
    return 'Assessment Engine v1.0'
  }
  return version
}

export function formatEngineModeLabel(mode: string | null | undefined): string {
  if (!mode || mode === 'member2_live') {
    return 'Server-Side Tax Engine'
  }
  return mode
}

export function formatDemonstrationNotice(rawNotice: string | null | undefined): string {
  if (!rawNotice || /member\s*2/i.test(rawNotice)) {
    return 'Academic demonstration dataset (synthetic Tamil Nadu-region parcel coordinates and hypothetical tax rates, Assessment Year 2026). Official municipal parcel boundaries and tax billing periods are not asserted.'
  }
  return rawNotice
}

export function formatImportSourceLabel(sourceType: string | null | undefined): string {
  if (!sourceType) return '—'
  if (sourceType === 'member2_seed') return 'Baseline Roll Seed'
  if (sourceType === 'member2_v2_cutover') return 'Engine v2.0 Upgrade'
  if (sourceType === 'csv_upload') return 'Staff CSV Upload'
  return sourceType
    .replace(/member2[_-]?/gi, 'engine_')
    .replace(/_/g, ' ')
}

export function formatOperationalDetail(detail: string | null | undefined): string {
  if (!detail) return '—'
  return detail
    .replace(/Controlled V2 cutover to /gi, 'Dataset upgrade to ')
    .replace(/member2-v2\.0/gi, 'Assessment Engine v2.0')
    .replace(/member2-v1\.0/gi, 'Assessment Engine v1.0')
    .replace(/Member 2 delivered dataset/gi, 'synthetic baseline dataset')
    .replace(/Member 2 assessment engine/gi, 'Assessment Engine v2.0')
    .replace(/\bMember\s*2\b/gi, 'Server-Side')
}
