import { cn } from '@/lib/utils'

interface CivicAtlasLogoProps {
  variant?: 'on-hero' | 'on-sidebar' | 'on-light' | 'on-violet' | 'on-indigo'
  compact?: boolean
  className?: string
}

export function CivicAtlasLogo({
  variant = 'on-sidebar',
  compact = false,
  className,
}: CivicAtlasLogoProps) {
  const isLightText =
    variant === 'on-hero' ||
    variant === 'on-sidebar' ||
    variant === 'on-violet' ||
    variant === 'on-indigo'

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150',
          isLightText
            ? 'border-white/20 bg-white/10'
            : 'border-edge bg-surface-elevated'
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
            fill={isLightText ? 'var(--ca-brand-accent-soft)' : 'var(--ca-brand-accent-soft)'}
            stroke={isLightText ? 'var(--ca-brand-highlight)' : 'var(--ca-brand-primary)'}
            strokeWidth="1.75"
          />
          <circle cx="12" cy="11" r="3.1" fill="var(--ca-brand-accent)" />
          <path
            d="M12 14.2V17.5"
            stroke={isLightText ? 'var(--ca-hero-fg)' : 'var(--foreground)'}
            strokeLinecap="round"
            strokeWidth="1.8"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            'font-brand text-xl font-bold lowercase tracking-[-0.03em]',
            isLightText ? 'text-[var(--ca-hero-fg)]' : 'text-ink'
          )}
        >
          civic
          <span style={{ color: isLightText ? 'var(--ca-brand-accent)' : 'var(--ca-brand-accent-ink)' }}>
            .
          </span>
          atlas
        </span>
      )}
    </span>
  )
}
