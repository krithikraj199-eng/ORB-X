# ORB-X — Brand Guidelines

**Product Name:** ORB-X (*Optimized Revenue & Building Exploration*)  
**Tagline:** *Beyond Maps. Beyond Data.* (Welcome Hero Statement: *SMARTER CITIES. CLEARER DECISIONS.*)  
**Category:** Urban Spatial Intelligence  
**Academic Title:** Municipal Property Tax GIS Assessment & Audit Tool

---

## 1. Brand Positioning & Personality

ORB-X transforms complex municipal parcel registries, spatial geometry, and tax audit discrepancies into clear, accountable urban spatial intelligence. It pairs **municipal trustworthiness** with **metallic Obsidian & Copper industrial craftsmanship** — rejecting dated enterprise clutter and generic SaaS templates.

---

## 2. Logo System (`ORB-X`)

- **Primary Full Lockup (`OrbXLogo` / `orbx-logo-full.svg`):** Uppercase **`ORB-X`** wordmark paired with the central 3-building architectural cluster grounded on a curved horizon arc inside spherical globe longitude curves and dual intersecting diagonal orbital satellite rings, underscored by **`BEYOND MAPS. BEYOND DATA.`**
- **Core Emblem Rules (Approved Reference Compliance):**
  - Central 3-tower building silhouette as the primary center icon (tall slanted-roof tower flanked by window-lit municipal blocks).
  - Non-cross globe curvature + dual diagonal elliptical orbital rings with satellite tip spheres (zero cross symbol `+`, zero diamond pin).
- **Required Production Variants (`frontend/src/assets/brand/` & `frontend/public/`):**
  - `OrbXLogo.tsx` (`variant`: `'on-hero' | 'on-sidebar' | 'on-dark' | 'on-light' | 'monochrome'`, `compact`, `iconOnly`, `showTagline`)
  - `orbx-logo-full.svg`, `orbx-icon.svg`, `orbx-logo-light.svg`, `orbx-logo-dark.svg`, `orbx-logo-mono.svg`, `favicon.svg`, `orbx-icon-192.png`, and `orbx-og-preview.png` (`1200×630` social share card).

---

## 3. Approved Colour System (Obsidian & Copper Default)

**Obsidian & Copper** is the default brand identity for all first-time visitors (`obsidian-copper`, Light operational surfaces with Obsidian hero/sidebar chrome), while preserving `Electric Violet` and four additional curated presets inside **Theme Studio**.

| Token Name | Hex | Role |
| :--- | :--- | :--- |
| **Obsidian Black** | `#18181B` | Primary brand, Welcome hero backdrop, display typography ink |
| **Metallic Copper** | `#B87333` | Primary CTA buttons (paired with `#18181B` ink, `4.69:1` AA), active GIS rings, key metrics |
| **Aged Bronze Copper** | `#8C4E19` | Accessible small copper text & links on light Porcelain/Card surfaces (`5.56:1` AA) |
| **Champagne Copper** | `#E7B98D` | Hero headline highlights (`CITIES.`, `DECISIONS.`), dark-mode accents, cadastral grid hairlines |
| **Warm Stone** | `#D6D3D1` | Neutral borders, table dividers, secondary chart baseline (`--ca-chart-4`) |
| **Porcelain White** | `#F5F5F4` | Default light-mode operational background |
| **Pure White / Dark Charcoal** | `#FFFFFF` / `#27272A` | Light card/HUD surfaces vs Dark mode Charcoal surfaces (`#09090B` page, `#323236` elevated, `#FAFAF9` ink, `#A1A1AA` muted) |

### Semantic Assessment & Audit Palette (Strictly Brand-Independent)
- **Matched:** `#0D9488` (Light `#115E59` on `#CCFBF1`; Dark `#5EEAD4` on `rgba(13,148,136,0.2)`)
- **Over-assessed:** `#D97706` (Light `#92400E` on `#FEF3C7`; Dark `#FCD34D` on `rgba(217,119,6,0.22)`)
- **Under-assessed:** `#E11D48` (Light `#9F1239` on `#FFE4E6`; Dark `#FDA4AF` on `rgba(225,29,72,0.22)`)
- **Missing data:** `#475569` (Light `#1E293B` on `#E2E8F0`; Dark `#CBD5E1` on `rgba(71,85,105,0.32)`)

---

## 4. Typography System

| Role | Font Family | Weights | License | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display Headlines** | `Unbounded` | 600, 700, 800 | SIL OFL 1.1 | Welcome hero (`SMARTER CITIES. CLEARER DECISIONS.`), oversized statements |
| **Brand & Editorial** | `Syne` | 600, 700, 800 | SIL OFL 1.1 | `ORB-X` wordmark, creative indices, operational section headings |
| **Application UI** | `Plus Jakarta Sans` | 400, 500, 600, 700 | SIL OFL 1.1 | Navigation, forms, drawers, modals, tables, tooltips |
| **Technical & GIS** | `Space Mono` | 400, 700 | SIL OFL 1.1 | Parcel IDs, coordinates, currency totals, ward codes |

---

## 5. Original Artwork, 3D Illustrations & Evidence Integrity

- **Seamless Vector & Isometric Art:** Isometric municipal city models, cadastral parcel planes, and beacon pins must float directly on `#6200EE` without dark rectangular borders or nested miniature UI screenshots. Use crisp inline SVG geometry where clean vector rendering prevents broken image assets (as demonstrated on Staff Login).
- **Non-Evidence Guardrail:** Artistic city illustrations are conceptual brand storytelling only and must **never** be represented as verified cadastral surveys, official tax records, or real satellite evidence.
- **Discrepancy vs Violation Language:** Automated flags must always be labeled **`Potential Discrepancy`** until an assessor confirms them through the Manual Verification Workflow (`Verified Violation`).
- **Synthetic Data Labeling:** Demo data must always display a visible `Synthetic Sample Dataset` indicator.
