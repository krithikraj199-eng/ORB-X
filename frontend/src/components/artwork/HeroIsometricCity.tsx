interface HeroIsometricCityProps {
  className?: string
}

/**
 * Original multi-layered isometric civic architecture & spatial telemetry sculpture.
 * Layer class names (`hero-layer-*`) allow GSAP ScrollTrigger & quickTo parallax choreography
 * without altering DOM geometry or layout flow.
 */
export function HeroIsometricCity({ className = '' }: HeroIsometricCityProps) {
  return (
    <svg
      viewBox="0 0 640 580"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Conceptual isometric architectural city sculpture with solar orange spatial markers"
      className={className}
    >
      <defs>
        <linearGradient id="ca-slab-top" x1="120" y1="220" x2="520" y2="430" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#3B0764" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id="ca-tower-roof" x1="250" y1="140" x2="365" y2="215" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="ca-tower-left" x1="250" y1="185" x2="310" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EDE9FE" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
        <linearGradient id="ca-tower-right" x1="310" y1="185" x2="375" y2="335" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5145F5" />
          <stop offset="100%" stopColor="#140E2B" />
        </linearGradient>
        <linearGradient id="ca-block-left" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="ca-block-right" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4338CA" />
          <stop offset="100%" stopColor="#140E2B" />
        </linearGradient>
        <linearGradient id="ca-orange-orb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFB088" />
          <stop offset="55%" stopColor="#FF783E" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="ca-glass-plane" x1="180" y1="110" x2="460" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.06" />
        </linearGradient>
        <filter id="ca-soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="18" stdDeviation="14" floodColor="#140E2B" floodOpacity="0.38" />
        </filter>
        <filter id="ca-orange-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#FF783E" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Layer 1: Cartographic Radar Rings & Terrain Contours */}
      <g className="hero-layer-terrain">
        <ellipse
          cx="320"
          cy="326"
          rx="258"
          ry="136"
          stroke="#DDD6FE"
          strokeOpacity="0.2"
          strokeWidth="1.25"
          strokeDasharray="6 8"
        />
        <ellipse
          cx="320"
          cy="326"
          rx="208"
          ry="108"
          stroke="#DDD6FE"
          strokeOpacity="0.3"
          strokeWidth="1"
        />
        {/* Topographic outer contour curves */}
        <path
          d="M72 346 C140 278, 226 420, 316 408 C406 396, 480 282, 570 330"
          stroke="#DDD6FE"
          strokeOpacity="0.22"
          strokeWidth="1.25"
          fill="none"
        />
        <path
          d="M96 382 C176 320, 260 448, 356 430 C442 414, 512 318, 554 362"
          stroke="#FF783E"
          strokeOpacity="0.26"
          strokeWidth="1.25"
          strokeDasharray="4 6"
          fill="none"
        />
        {/* Corner coordinate fiducials */}
        <g stroke="#DDD6FE" strokeOpacity="0.5" strokeWidth="1.5">
          <path d="M96 130 V146 M88 138 H104" />
          <path d="M540 156 V172 M532 164 H548" />
          <path d="M114 452 V468 M106 460 H122" />
          <path d="M518 458 V474 M510 466 H526" />
        </g>
      </g>

      {/* Layer 2: Base Isometric Terrain Platform & Cadastral Streets */}
      <g className="hero-layer-parcels" filter="url(#ca-soft-shadow)">
        {/* Lower extruded terrain plinth */}
        <polygon points="88,332 320,456 320,476 88,352" fill="#2E1065" />
        <polygon points="552,332 320,456 320,476 552,352" fill="#140E2B" />
        <polygon
          points="320,208 552,332 320,456 88,332"
          fill="url(#ca-slab-top)"
          stroke="#DDD6FE"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />

        {/* Isometric Cadastral Grid Subdivision */}
        <g stroke="#DDD6FE" strokeOpacity="0.28" strokeWidth="1">
          <line x1="146" y1="301" x2="378" y2="425" />
          <line x1="204" y1="270" x2="436" y2="394" />
          <line x1="262" y1="239" x2="494" y2="363" />
          <line x1="146" y1="363" x2="378" y2="239" />
          <line x1="204" y1="394" x2="436" y2="270" />
          <line x1="262" y1="425" x2="494" y2="301" />
        </g>

        {/* Highlighted Assessed & Discrepancy Parcel Footprints */}
        <polygon
          points="204,332 262,301 320,332 262,363"
          fill="#0D9488"
          fillOpacity="0.32"
          stroke="#5EEAD4"
          strokeWidth="1.5"
        />
        <polygon
          points="320,332 378,301 436,332 378,363"
          fill="#FF783E"
          fillOpacity="0.26"
          stroke="#FF783E"
          strokeWidth="1.5"
        />
        <polygon
          points="262,363 320,332 378,363 320,394"
          fill="#FFFFFF"
          fillOpacity="0.18"
          stroke="#FFFFFF"
          strokeOpacity="0.6"
          strokeWidth="1.25"
        />

        {/* Animated Spatial Route Vector */}
        <path
          className="hero-pulse-line"
          d="M174 348 L262 301 L320 332 L408 286 L464 316"
          stroke="#FF783E"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="8 6"
        />
      </g>

      {/* Layer 3: Architectural Isometric Civic Blocks */}
      <g className="hero-layer-architecture">
        {/* West Commercial Annex */}
        <g>
          <polygon points="154,284 204,258 254,284 204,310" fill="#FFFFFF" fillOpacity="0.92" />
          <polygon points="154,284 204,310 204,364 154,338" fill="url(#ca-block-left)" />
          <polygon points="204,310 254,284 254,338 204,364" fill="url(#ca-block-right)" />
          {/* Facade ribs */}
          <line x1="166" y1="298" x2="196" y2="314" stroke="#6200EE" strokeOpacity="0.35" strokeWidth="1.5" />
          <line x1="166" y1="312" x2="196" y2="328" stroke="#6200EE" strokeOpacity="0.35" strokeWidth="1.5" />
          <line x1="166" y1="326" x2="196" y2="342" stroke="#6200EE" strokeOpacity="0.35" strokeWidth="1.5" />
        </g>

        {/* North Civic Data Vault */}
        <g>
          <polygon points="274,218 320,194 366,218 320,242" fill="#EDE9FE" />
          <polygon points="274,218 320,242 320,294 274,270" fill="#A78BFA" />
          <polygon points="320,242 366,218 366,270 320,294" fill="#312E81" />
        </g>

        {/* Central Civic Atlas Landmark Tower (Stepped Twin-Tier Architecture) */}
        <g filter="url(#ca-soft-shadow)">
          {/* Cast ground shadow */}
          <polygon points="262,332 320,302 384,334 320,364" fill="#140E2B" fillOpacity="0.4" />
          {/* Lower Main Podium */}
          <polygon points="246,248 310,214 374,248 310,282" fill="#F5F3FF" />
          <polygon points="246,248 310,282 310,356 246,322" fill="url(#ca-tower-left)" />
          <polygon points="310,282 374,248 374,322 310,356" fill="url(#ca-tower-right)" />

          {/* Upper Stepped Lantern Crown */}
          <polygon points="268,176 310,154 352,176 310,198" fill="url(#ca-tower-roof)" />
          <polygon points="268,176 310,198 310,262 268,240" fill="url(#ca-tower-left)" />
          <polygon points="310,198 352,176 352,240 310,262" fill="url(#ca-tower-right)" />

          {/* Architectural vertical glass mullions */}
          <g stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2">
            <line x1="280" y1="188" x2="280" y2="244" />
            <line x1="295" y1="196" x2="295" y2="252" />
            <line x1="324" y1="196" x2="324" y2="252" />
            <line x1="338" y1="188" x2="338" y2="244" />
          </g>
          {/* Glowing Roof Deck */}
          <polygon
            points="286,174 310,162 334,174 310,186"
            fill="#FF783E"
            fillOpacity="0.88"
          />
        </g>

        {/* East Industrial Stepped Block */}
        <g>
          <polygon points="384,292 436,264 488,292 436,320" fill="#FFFFFF" />
          <polygon points="384,292 436,320 436,368 384,340" fill="url(#ca-block-left)" />
          <polygon points="436,320 488,292 488,340 436,368" fill="url(#ca-block-right)" />
          {/* Rooftop Solar Accent Prism */}
          <polygon points="418,278 436,268 454,278 436,288" fill="#FF783E" />
          <polygon points="418,278 436,288 436,298 418,288" fill="#EA580C" />
          <polygon points="436,288 454,278 454,288 436,298" fill="#9A3412" />
        </g>

        {/* South Residential Terraced Pavilion */}
        <g>
          <polygon points="274,368 320,344 366,368 320,392" fill="#EDE9FE" />
          <polygon points="274,368 320,392 320,424 274,400" fill="#C4B5FD" />
          <polygon points="320,392 366,368 366,400 320,424" fill="#4338CA" />
        </g>
      </g>

      {/* Layer 4: Elevated Floating Cadastral Scan Plane & Solar Orange Sculptures */}
      <g className="hero-layer-sculptures">
        {/* Translucent Elevated GIS Analysis Layer */}
        <g className="hero-float-slow">
          <polygon
            points="310,92 434,158 310,224 186,158"
            fill="url(#ca-glass-plane)"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.25"
            strokeDasharray="5 5"
          />
          <line x1="248" y1="125" x2="372" y2="191" stroke="#FFFFFF" strokeOpacity="0.3" />
          <line x1="248" y1="191" x2="372" y2="125" stroke="#FFFFFF" strokeOpacity="0.3" />
          {/* Connector Drop Tethers */}
          <line x1="310" y1="158" x2="310" y2="174" stroke="#FF783E" strokeWidth="1.5" strokeDasharray="3 3" />
        </g>

        {/* Primary Solar Orange 3D Spatial Pin Beacon */}
        <g className="hero-float-beacon" filter="url(#ca-orange-glow)">
          <circle cx="310" cy="116" r="24" fill="#FF783E" fillOpacity="0.18" />
          <path
            d="M310 66 C292.3 66 278 80.3 278 98 C278 121 310 148 310 148 C310 148 342 121 342 98 C342 80.3 327.7 66 310 66 Z"
            fill="url(#ca-orange-orb)"
          />
          <circle cx="310" cy="96" r="10.5" fill="#FFFFFF" />
          <circle cx="310" cy="96" r="4.5" fill="#6200EE" />
        </g>

        {/* Secondary Floating Geometric Sculptures */}
        <g className="hero-float-slow">
          <circle cx="468" cy="212" r="14" fill="url(#ca-orange-orb)" filter="url(#ca-orange-glow)" />
          <circle cx="468" cy="212" r="22" stroke="#DDD6FE" strokeOpacity="0.45" strokeWidth="1.25" />

          {/* Floating Diamond Micro-Parcel */}
          <polygon
            points="152,196 178,182 204,196 178,210"
            fill="#FF783E"
            fillOpacity="0.92"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          <line x1="178" y1="210" x2="178" y2="262" stroke="#DDD6FE" strokeOpacity="0.45" strokeDasharray="3 3" />

          {/* Teal Verified Telemetry Node */}
          <circle cx="204" cy="306" r="8" fill="#0D9488" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="436" cy="242" r="7" fill="#FF783E" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      </g>
    </svg>
  )
}
