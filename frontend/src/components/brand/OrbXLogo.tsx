import { useId } from 'react'

import { cn } from '@/lib/utils'

export type OrbXLogoVariant =
  | 'on-hero'
  | 'on-sidebar'
  | 'on-dark'
  | 'on-light'
  | 'monochrome'

interface OrbXLogoProps {
  variant?: OrbXLogoVariant
  compact?: boolean
  showTagline?: boolean
  iconOnly?: boolean
  className?: string
}

/**
 * Official ORB-X (Optimized Revenue & Building Exploration) brand emblem & lockup.
 * Features the central 3-tower building cluster grounded on a curved horizon arc
 * within spherical longitude curves and dual diagonal orbital satellite rings.
 */
export function OrbXLogo({
  variant = 'on-sidebar',
  compact = false,
  showTagline = false,
  iconOnly = false,
  className,
}: OrbXLogoProps) {
  const uid = useId().replace(/:/g, '')
  const isMono = variant === 'monochrome'
  const isLightSurface = variant === 'on-light'
  const hideWordmark = compact || iconOnly

  const ringGradId = `${uid}-ring`
  const metalGradId = `${uid}-metal`
  const textGradId = `${uid}-text`

  const cutoutFill = isMono
    ? 'var(--background, #FFFFFF)'
    : isLightSurface
      ? '#FFFFFF'
      : '#0D0D10'

  const wordmarkColor = isMono
    ? 'currentColor'
    : isLightSurface
      ? '#18181B'
      : '#FAFAF9'

  const accentColor = isMono
    ? 'currentColor'
    : isLightSurface
      ? '#8C4E19'
      : '#E7B98D'

  const emblem = (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(hideWordmark ? 'h-6 w-6' : 'h-7 w-7', 'shrink-0')}
    >
      <defs>
        <linearGradient id={ringGradId} x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLightSurface ? '#B87333' : '#F6D7B9'} />
          <stop offset="50%" stopColor={isLightSurface ? '#8C4E19' : '#B87333'} />
          <stop offset="100%" stopColor={isLightSurface ? '#5C310D' : '#E7B98D'} />
        </linearGradient>
        <linearGradient id={metalGradId} x1="18" y1="16" x2="46" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLightSurface ? '#27272A' : '#F6D7B9'} />
          <stop offset="52%" stopColor={isLightSurface ? '#18181B' : '#B87333'} />
          <stop offset="100%" stopColor={isLightSurface ? '#5C310D' : '#7C4315'} />
        </linearGradient>
      </defs>

      {/* Spherical globe frame + non-intersecting latitude/longitude curves */}
      <circle
        cx="32"
        cy="32"
        r="19"
        stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
        strokeWidth="1.5"
        strokeOpacity={isMono ? 0.9 : 0.92}
      />
      <ellipse
        cx="32"
        cy="32"
        rx="10"
        ry="19"
        stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
        strokeWidth="1.1"
        strokeOpacity={isMono ? 0.65 : 0.65}
      />
      <path
        d="M15.8 22.5C20.5 19.5 43.5 19.5 48.2 22.5"
        stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
        strokeWidth="1.1"
        strokeOpacity={isMono ? 0.6 : 0.65}
        strokeLinecap="round"
      />
      <path
        d="M16.2 42.2C21.5 45.2 42.5 45.2 47.8 42.2"
        stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
        strokeWidth="1.1"
        strokeOpacity={isMono ? 0.6 : 0.65}
        strokeLinecap="round"
      />

      {/* Dual diagonal orbital rings forming subtle X sweep */}
      <g transform="rotate(-35 32 32)">
        <ellipse
          cx="32"
          cy="32"
          rx="28.5"
          ry="10.2"
          stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
          strokeWidth="1.55"
        />
      </g>
      <g transform="rotate(35 32 32)">
        <ellipse
          cx="32"
          cy="32"
          rx="28.5"
          ry="10.2"
          stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
          strokeWidth="1.55"
        />
      </g>

      {/* Orbital satellite spheres at upper tips */}
      <circle
        cx="9.5"
        cy="16.2"
        r="2.4"
        fill={isMono ? 'currentColor' : isLightSurface ? '#8C4E19' : '#E7B98D'}
      />
      <circle
        cx="54.5"
        cy="16.2"
        r="2.4"
        fill={isMono ? 'currentColor' : isLightSurface ? '#8C4E19' : '#E7B98D'}
      />

      {/* Curved urban ground horizon arc supporting central 3-building cluster */}
      <path
        d="M16.5 39.2C23.5 36.4 40.5 36.4 47.5 39.2"
        stroke={isMono ? 'currentColor' : `url(#${ringGradId})`}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Left architectural block */}
      <path
        d="M20.2 37.8V28.2L26 25.8V37.2Z"
        fill={isMono ? 'currentColor' : `url(#${metalGradId})`}
      />
      <rect x="21.7" y="29.4" width="1.35" height="1.5" fill={cutoutFill} />
      <rect x="23.6" y="28.7" width="1.35" height="1.5" fill={cutoutFill} />
      <rect x="21.7" y="32.1" width="1.35" height="1.5" fill={cutoutFill} />
      <rect x="23.6" y="31.5" width="1.35" height="1.5" fill={cutoutFill} />

      {/* Center slanted-roof municipal tower */}
      <path
        d="M27.4 37.2V21.8L36.6 17.6V37.2Z"
        fill={isMono ? 'currentColor' : `url(#${metalGradId})`}
      />
      <rect x="29.5" y="23.4" width="1.5" height="12.5" rx="0.4" fill={cutoutFill} />
      <rect x="32.9" y="21.4" width="1.5" height="14.5" rx="0.4" fill={cutoutFill} />

      {/* Right architectural block */}
      <path
        d="M38 37.2V25.8L43.8 28.2V37.8Z"
        fill={isMono ? 'currentColor' : `url(#${metalGradId})`}
      />
      <rect x="39.1" y="28.7" width="1.35" height="1.5" fill={cutoutFill} />
      <rect x="41.0" y="29.4" width="1.35" height="1.5" fill={cutoutFill} />
      <rect x="39.1" y="31.5" width="1.35" height="1.5" fill={cutoutFill} />
      <rect x="41.0" y="32.1" width="1.35" height="1.5" fill={cutoutFill} />
    </svg>
  )

  if (iconOnly) {
    return (
      <span className={cn('inline-flex items-center justify-center select-none', className)}>
        {emblem}
      </span>
    )
  }

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative flex shrink-0 items-center justify-center rounded-xl border transition-transform duration-150',
          hideWordmark ? 'h-9 w-9' : 'h-10 w-10',
          isMono
            ? 'border-current/25 bg-transparent'
            : isLightSurface
              ? 'border-edge bg-surface-elevated shadow-xs'
              : 'border-white/15 bg-[#09090B]/90 shadow-xs'
        )}
      >
        {emblem}
      </span>

      {!hideWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className="font-brand text-[19px] font-extrabold uppercase tracking-[0.14em]"
            style={{ color: wordmarkColor }}
          >
            ORB
            <span
              id={textGradId}
              style={{ color: accentColor }}
            >
              -
            </span>
            X
          </span>
          {showTagline && (
            <span
              className="mt-1 font-mono text-[8.5px] font-bold uppercase tracking-[0.2em]"
              style={{
                color: isMono ? 'currentColor' : isLightSurface ? '#52525B' : '#D6D3D1',
              }}
            >
              BEYOND MAPS. BEYOND DATA.
            </span>
          )}
        </span>
      )}
    </span>
  )
}
