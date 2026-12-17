interface SpatialAuditPreviewCardProps {
  activeIndex: number
}

const MODE_LABELS = [
  '01 / SPATIAL PARCEL MAPPING',
  '02 / PROPERTY TAX FORMULA ENGINE',
  '03 / DISCREPANCY FLAG AUDIT',
  '04 / SCHEMA & CSV INGESTION',
]

/**
 * Tilted floating vector cartography preview synchronized with the 4 editorial feature rows.
 */
export function SpatialAuditPreviewCard({ activeIndex }: SpatialAuditPreviewCardProps) {
  const safeIndex = Math.min(3, Math.max(0, activeIndex))

  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      {/* Floating Header Tag */}
      <div className="mb-3 inline-flex -rotate-2 items-center gap-2 rounded-lg bg-brand-primary px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-white shadow-md">
        <span className="h-2 w-2 rounded-full bg-brand-accent" />
        SPATIAL AUDIT ENGINE
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-edge bg-surface p-5 shadow-xl transition-transform duration-300 lg:-rotate-2 lg:hover:rotate-0">
        <div className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          <span>{MODE_LABELS[safeIndex]}</span>
          <span className="rounded bg-brand-accent-soft px-2 py-0.5 text-ink">
            Assessment Year 2026
          </span>
        </div>

        <svg
          viewBox="0 0 420 280"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Conceptual cadastral audit blueprint illustrating spatial intelligence layers"
          className="w-full rounded-2xl border border-edge bg-canvas"
        >
          {/* Cartographic Base Grid */}
          <defs>
            <pattern id="audit-mini-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="var(--border)" strokeWidth="1" />
            </pattern>
            <radialGradient id="discrepancy-heat" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E11D48" stopOpacity="0.42" />
              <stop offset="55%" stopColor="var(--ca-brand-accent)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--ca-brand-accent)" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="420" height="280" fill="var(--background)" />
          <rect width="420" height="280" fill="url(#audit-mini-grid)" />

          {/* Diagonal Urban Arterial Corridors */}
          <path d="M0 95 L420 215" stroke="var(--card)" strokeWidth="10" />
          <path d="M125 0 L285 280" stroke="var(--card)" strokeWidth="12" />
          <path d="M350 0 L205 280" stroke="var(--card)" strokeWidth="7" />

          {/* Stylized Cadastral Parcel Polygons */}
          <g className="transition-opacity duration-300">
            <polygon
              points="46,56 122,42 146,112 68,128"
              fill={safeIndex === 0 ? 'var(--ca-brand-accent)' : '#0D9488'}
              fillOpacity={safeIndex === 0 ? '0.26' : '0.16'}
              stroke={safeIndex === 0 ? 'var(--ca-brand-accent)' : '#0D9488'}
              strokeWidth="1.5"
            />
            <polygon
              points="162,72 248,54 276,134 188,152"
              fill={safeIndex === 2 ? '#E11D48' : 'var(--ca-brand-primary)'}
              fillOpacity="0.22"
              stroke={safeIndex === 2 ? '#E11D48' : 'var(--ca-brand-primary)'}
              strokeWidth="2"
            />
            <polygon
              points="286,88 364,74 382,150 302,166"
              fill="#D97706"
              fillOpacity="0.18"
              stroke="#D97706"
              strokeWidth="1.5"
            />
            <polygon
              points="76,154 176,164 196,238 94,228"
              fill="#0D9488"
              fillOpacity="0.18"
              stroke="#0D9488"
              strokeWidth="1.5"
            />
            <polygon
              points="212,174 306,184 320,252 224,242"
              fill={safeIndex === 1 ? 'var(--ca-brand-accent)' : '#475569'}
              fillOpacity={safeIndex === 1 ? '0.26' : '0.15'}
              stroke={safeIndex === 1 ? 'var(--ca-brand-accent)' : '#475569'}
              strokeWidth="1.75"
            />
          </g>

          {/* Discrepancy Halo Overlay (Highlighted when Index 0 or 2 is active) */}
          <circle
            cx="222"
            cy="112"
            r={safeIndex === 2 ? 78 : 56}
            fill="url(#discrepancy-heat)"
            opacity={safeIndex === 1 ? 0.35 : 0.9}
          />

          {/* Isometric Overlay Pins */}
          <g>
            <circle cx="102" cy="86" r="7" fill="#0D9488" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="222" cy="108" r="9" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="332" cy="118" r="7" fill="#D97706" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="142" cy="196" r="7" fill="#0D9488" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="268" cy="216" r="8" fill="var(--ca-brand-accent)" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>

          {/* Telemetry Formula Badge when Assessment / Pipeline is hovered */}
          {safeIndex === 1 && (
            <g>
              <rect x="24" y="218" width="230" height="42" rx="10" fill="#18181B" />
              <text x="38" y="236" fill="var(--ca-brand-neutral)" fontSize="9.5" fontFamily="Space Mono, monospace">
                built_up × rate × mult × (1 - dep)
              </text>
              <text x="38" y="251" fill="var(--ca-brand-highlight)" fontSize="9.5" fontWeight="700" fontFamily="Space Mono, monospace">
                ASSESSMENT ENGINE v2.0
              </text>
            </g>
          )}

          {safeIndex === 3 && (
            <g>
              <rect x="190" y="20" width="208" height="44" rx="10" fill="#18181B" />
              <text x="204" y="39" fill="#FAFAF9" fontSize="9.5" fontWeight="700" fontFamily="Space Mono, monospace">
                SCHEMA CHECK → AUDIT QUEUE
              </text>
              <text x="204" y="54" fill="#5EEAD4" fontSize="9" fontFamily="Space Mono, monospace">
                GIS VALIDATION &amp; DEDUP GUARD
              </text>
            </g>
          )}
        </svg>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-canvas px-2.5 py-1 font-mono font-bold text-ink">
            <span className="h-2 w-2 rounded-full bg-[#0D9488]" /> Matched
            <span className="mx-1 text-ink-muted">·</span>
            <span className="h-2 w-2 rounded-full bg-[#E11D48]" /> Under-assessed
          </span>
          <span className="font-mono font-bold text-brand-accent-ink">
            Conceptual Vector Schematic
          </span>
        </div>
      </div>
    </div>
  )
}
