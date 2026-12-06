import { cn } from '@/lib/utils'

interface CivicAtlasLogoProps {
  variant?: 'on-violet' | 'on-indigo' | 'on-light'
  compact?: boolean
  className?: string
}

export function CivicAtlasLogo({
  variant = 'on-indigo',
  compact = false,
  className,
}: CivicAtlasLogoProps) {
  const isLightText = variant === 'on-violet' || variant === 'on-indigo'

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150',
          isLightText
            ? 'border-white/25 bg-white/12'
            : 'border-whisper-lavender bg-frost-grey'
        )}
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M12 2.5L21.5 12L12 21.5L2.5 12L12 2.5Z"
            fill={isLightText ? 'rgba(221, 214, 254, 0.22)' : '#DDD6FE'}
            stroke={isLightText ? '#DDD6FE' : '#5145F5'}
            strokeWidth="1.75"
          />
          <circle cx="12" cy="11" r="3.1" fill="#FF783E" />
          <path
            d="M12 14.2V17.5"
            stroke={isLightText ? '#FFFFFF' : '#140E2B'}
            strokeLinecap="round"
            strokeWidth="1.8"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            'font-brand text-xl font-bold lowercase tracking-[-0.03em]',
            isLightText ? 'text-pure-white' : 'text-deep-violet-ink'
          )}
        >
          civic
          <span className={isLightText ? 'text-solar-orange' : 'text-electric-violet'}>
            .
          </span>
          atlas
        </span>
      )}
    </span>
  )
}
