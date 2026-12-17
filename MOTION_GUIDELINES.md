# CIVIC ATLAS — Motion & Animation Guidelines

**Operational Micro-Motion:** `motion/react` (`LazyMotion` + `domAnimation` + `<MotionConfig reducedMotion="user">`)  
**Editorial Choreography:** `gsap` + `gsap/ScrollTrigger` (`WelcomePage.tsx` & `StaffLoginPage.tsx`)  
**Accessibility Standard:** OS `prefers-reduced-motion: reduce` enforced via both `gsap.matchMedia()` and `<MotionConfig reducedMotion="user">` + CSS fallback in [index.css](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/index.css)

---

## 1. Core Motion Philosophy

CIVIC ATLAS divides motion into two strict regimes matching [DESIGN.md](./DESIGN.md):
1. **Welcome & Staff Access Surfaces (`/` and `/login`):** Kinetic masked headline entrances, ambient floating 3D sculptural levitation, desktop-only subtle cursor parallax (`quickTo`), slow orbital rotation, and scroll-triggered editorial reveals.
2. **Operational GIS & Audit Workspace (`/app/*`):** Crisp, distraction-free UI transitions (`sidebar` width `200ms`, drawer transitions, interactive hover lifts `-1px`) with zero ambient looping inside data tables or map controls.

All animations animate GPU-composited properties (`transform`, `opacity`) — never layout-triggering geometry.

---

## 2. Implemented Motion Choreography (Phase 2 Verified)

### 2.1 Welcome Page (`WelcomePage.tsx`)
- **Masked Headline Reveal (`.hero-reveal-word`):** Line-by-line clipped vertical slide (`yPercent: 108 -> 0`, `opacity: 0 -> 1`, `duration: 0.72s`, `stagger: 0.08s`, `ease: "power3.out"`).
- **Supporting Elements (`.hero-stagger-fade`):** Eyebrow badge, lead copy, and CTA row enter smoothly (`y: 18 -> 0`, `opacity: 0 -> 1`, `delay: 0.16s`, `stagger: 0.09s`).
- **Floating Sculpture (`.hero-float-sculpture`):** Ambient `y: -8px` vertical sine wave (`3.4s`, `yoyo: true`, `repeat: -1`), rendering the dedicated Obsidian & Copper city WebP render (`civic-sculpture-obsidian.webp`) by default, `civic-sculpture-hero.webp` for Electric Violet, or the theme-reactive `VECTOR CAD` inline SVG across all 6 presets and custom palettes. Interactive `3D SCULPTURE` / `VECTOR CAD` toggle buttons are mounted *outside* the floating container to guarantee click stability.
- **Desktop Pointer Parallax:** `gsap.quickTo(stage, 'x' | 'y')` bounded within `±10px / ±8px`, enabled strictly when `(pointer: fine)` matches and reduced motion is off.
- **Cartographic Orbit Ring (`.hero-orbit-ring`):** Slow `48s` linear rotation on dashed SVG coordinate ellipse.
- **Scroll-Triggered Sections (`ScrollTrigger`):**
  - `.workflow-card` staggered entrance (`start: "top 84%"`, `once: true`).
  - `.capability-row` staggered entrance (`start: "top 82%"`, `once: true`) paired with live CSS layer switching inside `SpatialAuditPreviewCard.tsx`.

### 2.2 Staff Login (`StaffLoginPage.tsx`)
- **Split-Screen Entrance (`.login-hero-reveal`):** Smooth `0.6s` staggered fade-up.
- **Citadel Beacon Float (`.login-float`):** Subtle `y: -6px` ambient sine loop (`3.2s`) plus bounded pointer parallax (`±9px / ±7px`) on the architectural sculpture wrap.

### 2.3 Reduced-Motion Safety (`gsap.matchMedia()`)
Inside both `WelcomePage.tsx` and `StaffLoginPage.tsx`, `gsap.matchMedia()` checks `(prefers-reduced-motion: reduce)`:
- Clears any transform/opacity holds immediately (`clearProps: 'all'`).
- Skips infinite ambient loops, orbital spins, scroll triggers, and pointer parallax listeners cleanly on unmount (`ctx.revert()`, `mm.revert()`).
