import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CopyCheck,
  Database,
  Download,
  FileSpreadsheet,
  MapPinOff,
  RefreshCw,
  ShieldAlert,
  UploadCloud,
} from 'lucide-react'

import { AppShell } from '@/components/layout/AppShell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatInr, formatNumber } from '@/lib/formatters'
import {
  fetchDataHistory,
  uploadDatasetCsv,
  validateDatasetCsv,
} from '@/services/api'
import type {
  DataUploadResponse,
  DataValidationResponse,
  DatasetImportRecord,
} from '@/types/property'

const REQUIRED_SCHEMA_COLUMNS = [
  'property_id',
  'ward_no',
  'property_type',
  'latitude',
  'longitude',
  'built_up_area_sqft',
  'construction_type',
  'building_age',
  'recorded_tax',
]

function downloadTemplateCsv() {
  const csv = [
    'property_id,ward_no,property_type,latitude,longitude,area_sqft,built_up_area_sqft,land_area_sqft,construction_type,building_age,assessment_year,usage_type,recorded_tax',
    'DEMO_001,1,Residential,13.0827,80.2707,1800,1500,300,Rcc,10,2026,Residential,3420.00',
    'DEMO_002,4,Commercial,13.0650,80.2420,2200,1900,300,Tiled,8,2026,Commercial,5200.00',
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'civic_atlas_template.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function DataManagementPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [validation, setValidation] = useState<DataValidationResponse | null>(null)
  const [uploadResult, setUploadResult] = useState<DataUploadResponse | null>(null)
  const [history, setHistory] = useState<DatasetImportRecord[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetchDataHistory()
      setHistory(res.items)
    } catch {
      // ignore initial history load error cleanly
    }
  }, [])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) void loadHistory()
    })
    return () => {
      active = false
    }
  }, [loadHistory])

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    setSelectedFile(file)
    setValidation(null)
    setUploadResult(null)
    setError(null)
  }

  const handleValidate = async () => {
    if (!selectedFile) return
    setBusy(true)
    setError(null)
    setUploadResult(null)
    try {
      const res = await validateDatasetCsv(selectedFile, 5.0)
      setValidation(res)
    } catch {
      setError('Validation request failed. Ensure file is valid UTF-8 CSV.')
    } finally {
      setBusy(false)
    }
  }

  const handleUploadCommit = async () => {
    if (!selectedFile) return
    setBusy(true)
    setError(null)
    try {
      const res = await uploadDatasetCsv(selectedFile, 5.0)
      setUploadResult(res)
      setValidation(res.validation)
      await loadHistory()
    } catch {
      setError('Upload failed validation or Member 2 pipeline execution.')
    } finally {
      setBusy(false)
    }
  }

  const pipelineStep = uploadResult
    ? 4
    : validation?.valid
      ? 3
      : validation
        ? 2
        : selectedFile
          ? 1
          : 0

  return (
    <AppShell
      title="Data Management"
      subtitle="Dry-run CSV schema validation, duplicate & coordinate diagnostics, and transactional SQLite ingestion."
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={downloadTemplateCsv}
            className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download CSV Template
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadHistory()}
            className="h-9 border-whisper-lavender bg-pure-white font-semibold text-deep-violet-ink"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh History
          </Button>
        </div>
      }
    >
      {error && (
        <Alert variant="destructive" className="mb-5">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Data Ingestion Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-6">
        {/* 4-Stage Validation Pipeline Progress */}
        <Card className="border-whisper-lavender bg-pure-white shadow-xs">
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-mono font-bold uppercase text-hyper-indigo">
                Validation Pipeline
              </span>
              <span className="font-mono font-semibold text-slate-violet">
                Step {pipelineStep} of 4
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
              {[
                { step: 1, label: '1. File Staged' },
                { step: 2, label: '2. Schema Check' },
                { step: 3, label: '3. Quality Diagnostics' },
                { step: 4, label: '4. Engine Committed' },
              ].map((s) => {
                const done = pipelineStep >= s.step
                return (
                  <div
                    key={s.step}
                    className={`rounded-xl border px-3 py-2 font-medium ${
                      done
                        ? 'border-electric-violet/35 bg-soft-lavender/45 text-deep-violet-ink'
                        : 'border-whisper-lavender bg-frost-grey/50 text-slate-violet'
                    }`}
                  >
                    <div className="mb-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full rounded-full ${
                          done ? 'w-full bg-electric-violet' : 'w-0'
                        }`}
                      />
                    </div>
                    <span>{s.label}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* 3 Diagnostic Cards (Stitch data-management.png) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="border-whisper-lavender bg-pure-white shadow-xs">
            <CardContent className="flex items-center gap-3.5 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                <CopyCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-violet">Duplicate Detection</div>
                <div className="font-mono text-lg font-bold text-deep-violet-ink">
                  {validation ? `${validation.duplicate_rows_removed} duplicates` : 'Awaiting CSV'}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-whisper-lavender bg-pure-white shadow-xs">
            <CardContent className="flex items-center gap-3.5 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-violet">Missing Value Detection</div>
                <div className="font-mono text-lg font-bold text-deep-violet-ink">
                  {validation ? `${validation.missing_data_count} incomplete` : 'Awaiting CSV'}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-whisper-lavender bg-pure-white shadow-xs">
            <CardContent className="flex items-center gap-3.5 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE4E6] text-[#BE123C]">
                <MapPinOff className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-violet">Invalid Coordinate Detection</div>
                <div className="font-mono text-lg font-bold text-deep-violet-ink">
                  {validation ? `${validation.invalid_gis_count} invalid GIS` : 'Awaiting CSV'}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-7">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
                <UploadCloud className="h-4 w-4 text-hyper-indigo" />
                Dataset Upload &amp; Staging
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-2 text-xs">
              <label
                htmlFor="csv-upload-input"
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-hyper-indigo/35 bg-frost-grey/60 p-8 text-center transition-colors hover:border-hyper-indigo hover:bg-soft-lavender/20"
              >
                <FileSpreadsheet className="mb-2 h-8 w-8 text-hyper-indigo" />
                <span className="font-semibold text-deep-violet-ink">
                  {selectedFile ? selectedFile.name : 'Choose a .csv dataset file to validate'}
                </span>
                <span className="mt-1 text-slate-violet">
                  Executes Member 2 preprocess_data, calculate_tax, and detect_discrepancies live
                </span>
                <input
                  id="csv-upload-input"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!selectedFile || busy}
                  onClick={() => void handleValidate()}
                  className="h-10 border-whisper-lavender font-semibold"
                >
                  Validate Schema (Dry Run)
                </Button>
                <Button
                  type="button"
                  disabled={!selectedFile || busy || (validation !== null && !validation.valid)}
                  onClick={() => void handleUploadCommit()}
                  className="h-10 bg-electric-violet font-semibold text-pure-white hover:bg-hyper-indigo"
                >
                  {busy ? 'Processing...' : 'Commit Validated Dataset'}
                </Button>
              </div>

              {validation && (
                <div
                  className={`space-y-2 rounded-xl border p-4 ${
                    validation.valid
                      ? 'border-[#0D9488]/30 bg-[#0D9488]/5'
                      : 'border-[#E11D48]/30 bg-[#FFE4E6]/40'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      {validation.valid ? 'Validation Passed' : 'Validation Failed'} ·{' '}
                      {validation.filename}
                    </span>
                    <span className="font-mono">
                      {validation.unique_rows_after_dedup} unique / {validation.total_rows} rows
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-4">
                    <div>Assessable: {validation.assessable_count}</div>
                    <div>Missing Data: {validation.missing_data_count}</div>
                    <div>Dupes Removed: {validation.duplicate_rows_removed}</div>
                    <div>Invalid GIS: {validation.invalid_gis_count}</div>
                  </div>
                  {validation.errors.length > 0 && (
                    <ul className="list-disc pl-4 text-[#BE123C]">
                      {validation.errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  )}
                  {validation.warnings.length > 0 && (
                    <ul className="list-disc pl-4 text-slate-violet">
                      {validation.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {uploadResult && (
                <Alert className="border-[#0D9488]/40 bg-[#CCFBF1]/40">
                  <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                  <AlertTitle>Dataset Persisted Successfully</AlertTitle>
                  <AlertDescription className="text-xs">
                    Replaced active property roll with {uploadResult.summary.total_properties} records · Estimated total:{' '}
                    {formatInr(uploadResult.summary.estimated_tax_sum)}.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card className="border-whisper-lavender bg-pure-white shadow-xs xl:col-span-5">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 font-brand text-base font-bold text-deep-violet-ink">
                <Database className="h-4 w-4 text-hyper-indigo" />
                Required CSV Schema Contract
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-2 text-xs text-slate-violet">
              <p>
                CSV uploads are parsed with literal blank preservation and normalized through Member 2&apos;s{' '}
                <code className="font-mono text-deep-violet-ink">preprocess_data</code> module:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {REQUIRED_SCHEMA_COLUMNS.map((col) => (
                  <span
                    key={col}
                    className="rounded-md border border-whisper-lavender bg-frost-grey px-2 py-1 font-mono text-[11px] font-semibold text-deep-violet-ink"
                  >
                    {col}
                  </span>
                ))}
              </div>
              <p className="text-[11px]">
                Optional fields: <code className="font-mono">area_sqft</code>,{' '}
                <code className="font-mono">land_area_sqft</code>,{' '}
                <code className="font-mono">assessment_year</code>,{' '}
                <code className="font-mono">usage_type</code>. Rows with invalid coordinates are excluded from GIS markers without erasing valid tax assessments.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Import History Table */}
        <Card className="overflow-hidden border-whisper-lavender bg-pure-white shadow-xs">
          <CardHeader className="border-b border-whisper-lavender py-3.5">
            <CardTitle className="font-brand text-base font-bold text-deep-violet-ink">
              Dataset Import Audit History
            </CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-frost-grey/70">
                  <TableHead className="px-4 py-3 font-mono text-[11px]">Filename</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px]">Source</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Accepted / Total</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Missing Data</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px]">Invalid GIS</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px]">Summary Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="px-4 py-3 font-mono text-xs font-bold text-deep-violet-ink">
                      {item.filename}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-slate-violet">
                      {item.source_type}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs">
                      {formatNumber(item.accepted_rows)} / {formatNumber(item.total_rows)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs">
                      {item.missing_data_count}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs">
                      {item.invalid_gis_count}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-slate-violet">
                      {item.summary_note ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </AppShell>
  )
}
