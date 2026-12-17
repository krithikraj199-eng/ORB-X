/**
 * Split-screen isometric municipal citadel illustration for Staff Login.
 * Consumes centralized CSS theme tokens dynamically across presets & custom colors.
 */
export function LoginIsometricSculpture({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Conceptual isometric municipal tower and spatial audit geometry"
      className={className}
    >
      <defs>
        <linearGradient id="lg-top" x1="190" y1="80" x2="290" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAFAF9" />
          <stop offset="100%" stopColor="var(--ca-brand-neutral)" />
        </linearGradient>
        <linearGradient id="lg-left" x1="190" y1="120" x2="240" y2="275" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--ca-brand-neutral)" />
          <stop offset="100%" stopColor="#52525B" />
        </linearGradient>
        <linearGradient id="lg-right" x1="240" y1="120" x2="290" y2="275" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--ca-brand-secondary)" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id="lg-pin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--ca-brand-highlight)" />
          <stop offset="60%" stopColor="var(--ca-brand-accent)" />
          <stop offset="100%" stopColor="#7C4315" />
        </linearGradient>
        <filter id="lg-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="16" stdDeviation="12" floodColor="#09090B" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Outer Dashed Geodesic Rings */}
      <circle
        cx="240"
        cy="210"
        r="192"
        stroke="var(--ca-brand-highlight)"
        strokeOpacity="0.22"
        strokeWidth="1.25"
        strokeDasharray="6 8"
      />
      <circle
        cx="240"
        cy="210"
        r="138"
        stroke="var(--ca-brand-highlight)"
        strokeOpacity="0.34"
        strokeWidth="1.25"
      />

      {/* Ground Diamond Grid Base */}
      <g filter="url(#lg-shadow)">
        <polygon
          points="240,174 398,256 240,338 82,256"
          fill="var(--ca-brand-secondary)"
          fillOpacity="0.72"
          stroke="var(--ca-brand-highlight)"
          strokeOpacity="0.48"
          strokeWidth="1.5"
        />
        <g stroke="var(--ca-brand-neutral)" strokeOpacity="0.22" strokeWidth="1">
          <line x1="135" y1="229" x2="293" y2="311" />
          <line x1="188" y1="201" x2="346" y2="283" />
          <line x1="135" y1="283" x2="293" y2="201" />
          <line x1="188" y1="311" x2="346" y2="229" />
        </g>
        {/* Inner parcel diamond */}
        <polygon
          points="240,224 294,252 240,280 186,252"
          fill="var(--ca-brand-accent)"
          fillOpacity="0.24"
          stroke="var(--ca-brand-accent)"
          strokeWidth="1.5"
        />
      </g>

      {/* Flanking Wing Volumes */}
      <g>
        <polygon points="128,216 168,196 208,216 168,236" fill="var(--ca-brand-neutral)" />
        <polygon points="128,216 168,236 168,274 128,254" fill="#71717A" />
        <polygon points="168,236 208,216 208,254 168,274" fill="var(--ca-brand-primary)" />

        <polygon points="274,224 316,202 358,224 316,246" fill="#FAFAF9" />
        <polygon points="274,224 316,246 316,282 274,260" fill="var(--ca-brand-neutral)" />
        <polygon points="316,246 358,224 358,260 316,282" fill="#09090B" />
      </g>

      {/* Central Citadel Tower */}
      <g filter="url(#lg-shadow)">
        <polygon points="196,136 240,114 284,136 240,158" fill="url(#lg-top)" />
        <polygon points="196,136 240,158 240,262 196,240" fill="url(#lg-left)" />
        <polygon points="240,158 284,136 284,240 240,262" fill="url(#lg-right)" />
        {/* Architectural window lines */}
        <g stroke="var(--ca-brand-accent)" strokeOpacity="0.55" strokeWidth="1.5">
          <line x1="206" y1="164" x2="232" y2="177" />
          <line x1="206" y1="180" x2="232" y2="193" />
          <line x1="206" y1="196" x2="232" y2="209" />
          <line x1="206" y1="212" x2="232" y2="225" />
        </g>
      </g>

      {/* Floating Dashed Plane Above Roof */}
      <polygon
        points="240,76 312,114 240,152 168,114"
        fill="var(--ca-brand-highlight)"
        fillOpacity="0.1"
        stroke="var(--ca-brand-highlight)"
        strokeOpacity="0.7"
        strokeDasharray="4 4"
      />

      {/* Metallic Accent Pin Beacon & Satellite Orbs */}
      <g className="login-float">
        <path
          d="M240 50 C227.8 50 218 59.8 218 72 C218 88 240 106 240 106 C240 106 262 88 262 72 C262 59.8 252.2 50 240 50 Z"
          fill="url(#lg-pin)"
        />
        <circle cx="240" cy="71" r="7" fill="#FAFAF9" />
        <circle cx="240" cy="71" r="3" fill="var(--ca-brand-primary)" />

        <circle cx="152" cy="176" r="7" fill="var(--ca-brand-accent)" stroke="#FAFAF9" strokeWidth="2" />
        <circle cx="326" cy="184" r="7" fill="var(--ca-brand-accent)" stroke="#FAFAF9" strokeWidth="2" />
      </g>
    </svg>
  )
}
