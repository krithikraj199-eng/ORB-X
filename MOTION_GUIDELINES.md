# CIVIC ATLAS — Motion & Animation Guidelines

**Primary Engine:** `motion/react` (Framer Motion)  
**Editorial Choreography:** `gsap` + `gsap/ScrollTrigger` (Welcome Page & Isometric Layers)  
**Optional 3D Enhancement:** `three` / `@react-three/fiber` (deferred unless strictly lightweight & justified for Welcome hero)  
**Accessibility Standard:** Full OS `prefers-reduced-motion` + user Setting override (`Settings & Profile > Reduce Motion`)

---

## 1. Core Motion Philosophy

CIVIC ATLAS divides motion into two strict regimes matching the dual-mood architecture in [DESIGN.md](./DESIGN.md):
1. **Welcome Experience (Expressive, Editorial, Kinetic):** Bold staggered typography entrances, subtle cursor-parallax depth on the isometric 3D city sculpture, and scroll-triggered section choreography.
2. **Operational GIS & Audit Workspace (Precision, Crisp, Zero Distraction):** Fast, functional spring physics for drawers, popovers, and tab indicators; subtle chart transitions; zero idle looping motion inside data tables or map toolbars.

All animations animate **exclusively GPU-composited properties (`transform`, `opacity`, `clip-path`)** — never layout-triggering properties (`top`, `left`, `width`, `height`, `margin`).

---

## 2. Motion Specifications by Surface & Pattern

### 2.1 Typography Entrance Animations (Welcome Page — GSAP)
- **Hero Headline (`SMARTER CITIES. CLEARER DECISIONS.`):** Line-by-line masked vertical reveal (`y: 48 -> 0`, `opacity: 0 -> 1`), `duration: 0.75s`, `ease: "power3.out"`, `stagger: 0.08s`.
- **Capability Index (`01 /` – `04 /`):** Triggered via `ScrollTrigger` (`start: "top 82%"`, `once: true`), sliding subtly (`y: 20 -> 0`, `opacity: 0 -> 1`, `stagger: 0.1s`).

### 2.2 Floating Architectural Artwork & Cursor Depth (Welcome & Login)
- **Ambient Float:** Gentle vertical levitation (`translateY(-6px <-> +6px)`, `duration: 5s`, `ease: "sine.inOut"`, `repeat: -1`, `yoyo: true`) applied only to secondary floating cadastral planes and beacons.
- **Cursor Parallax:** Lightweight pointer-tracking (`gsap.quickTo` on `x` / `y` within `±12px` bounds) active only on desktop pointer devices (`(pointer: fine)`).

### 2.3 Smooth Page Transitions (`Motion`)
- **Route Switch (`AnimatePresence mode="wait"`):** Fast `160ms` opacity + `6px` vertical settle (`ease: [0.22, 1, 0.36, 1]`) between operational views (`/app/overview`, `/app/gis`, `/app/properties`, etc.) so staff workflows feel instantaneous.

### 2.4 Refined Hover Effects & Button Tactile Feedback
- **Buttons:** `-1px` vertical lift on hover (`transition: { duration: 0.15 }`), `scale(0.985)` tactile press on `:active`. No neon outer glows.
- **Navigation Rail Items & Filter Pills:** `layoutId="active-nav-pill"` / `layoutId="status-pill"` shared-layout spring (`stiffness: 380, damping: 32`) for fluid indicator gliding.

### 2.5 Navigation Rail Collapse (`Sidebar`)
- Expanding/collapsing the Hyper Indigo rail (`68px <-> 224px`) transitions cleanly over `200ms` (`cubic-bezier(0.22, 1, 0.36, 1)`) while cross-fading text labels (`opacity` + `translateX(-4px -> 0)`).

### 2.6 Interactive Map Marker & Selection Transitions (GIS Workspace)
- **Marker Hover / Focus:** `scale(1 -> 1.15)` spring (`stiffness: 400, damping: 25`).
- **Selected Parcel Halo:** Soft Lavender (`#DDD6FE`) concentric ring expands from `scale(0.6) -> scale(1)` on selection; no continuous distracting pulse on unselected markers.
- **Map Layers Popover:** `scale(0.96 -> 1)`, `opacity(0 -> 1)` anchored `transform-origin: top right` (`150ms`).

### 2.7 Chart Animations (Recharts)
- `isAnimationActive={!prefersReducedMotion}` with `animationDuration={450}` and `animationEasing="ease-out"` on initial load; disable re-animation on minor filter tweaks (`animationDuration={200}`) to preserve visual continuity.

### 2.8 Property Details Drawer & Verification Sheet (`Motion`)
- **Slide-over Drawer:** Enters from right (`x: 28 -> 0`, `opacity: 0 -> 1`) via spring (`stiffness: 320, damping: 30`); on mobile viewports (`<768px`), slides up as a bottom sheet (`y: 100% -> 0`).

### 2.9 Skeleton Loading States & Dataset Import Progress
- **Skeleton Shimmers:** Linear gradient sweep (`background-position` or pseudo-element `translateX(-100% -> 100%)` over `1.4s` infinite) matching exact card, KPI, and table row dimensions.
- **Dataset Import Pipeline (`Data Management`):** Smooth `Progress` bar fill + step-badge cross-fade (`File Parsed` → `Column Mapping` → `Quality Checks` → `Ready to Import`).

---

## 3. Reduced-Motion & Performance Guardrails

- Wrap the React tree in `<MotionConfig reducedMotion="user">` (from `motion/react`), plus bind the in-app **Settings > Reduce Motion** toggle to `"always"` when enabled.
- Inside GSAP hooks (`useGSAP`), use `gsap.matchMedia()` with `reduceMotion: "(prefers-reduced-motion: reduce)"` to set `duration: 0`, disable parallax listeners, and skip infinite ambient loops.
- **Three.js / R3F Policy:** Only adopt `@react-three/fiber` if a lightweight `<150 KB` procedural isometric city canvas on the Welcome hero meets 60 FPS and LCP `< 2.5s` in Chrome DevTools; otherwise, use layered hardware-accelerated SVG + GSAP, which delivers crisp vector sharpness at a fraction of the bundle cost.
