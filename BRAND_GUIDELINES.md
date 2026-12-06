# CIVIC ATLAS — Brand Guidelines

**Product Name:** CIVIC ATLAS  
**Tagline:** *Smarter cities. Clearer decisions.*  
**Domain:** Municipal Property Tax GIS Assessment & Audit Intelligence

---

## 1. Brand Positioning & Personality

CIVIC ATLAS transforms complex municipal parcel registries, spatial geometry, and tax audit discrepancies into clear, accountable civic intelligence. It pairs **municipal trustworthiness** with **avant-garde spatial design** — rejecting dated enterprise clutter and generic SaaS templates.

---

## 2. Logo System (`civic.atlas`)

- **Primary Logotype:** Lowercase `civic.atlas` rendered in **Syne Bold (700)** (`-0.03em` tracking) with a distinct **Solar Orange (`#FF783E`)** or **Electric Violet (`#6200EE`)** separating dot.
- **Logomark (Compact Icon):** An isometric parcel diamond enclosing a sharp vertical location pin — used in the collapsed sidebar (`68px`), Staff Login showcase, and browser favicon.
- **Surface Rules:**
  - *On Electric Violet (`#6200EE`) / Hyper Indigo (`#5145F5`):* Pure White (`#FFFFFF`) wordmark + Solar Orange (`#FF783E`) / Soft Lavender (`#DDD6FE`) dot highlight.
  - *On Pure White (`#FFFFFF`) / Frost Grey (`#F4F5FA`):* Deep Violet Ink (`#140E2B`) wordmark + Electric Violet (`#6200EE`) dot.

---

## 3. Official Color System

All prior red velvet, gold, ivory, navy, mint, and charcoal palettes are permanently retired.

| Token Name | Hex | Role |
| :--- | :--- | :--- |
| **Electric Violet** | `#6200EE` | Welcome Page hero, Staff Login visual panel, display emphasis |
| **Hyper Indigo** | `#5145F5` | Operational sidebar rail, primary actions, active map selection rings |
| **Soft Lavender** | `#DDD6FE` | Subtle surface tints, active nav washes, buffer zones, chart fills |
| **Pure White** | `#FFFFFF` | Floating GIS HUD cards, drawers, tables, primary text on `#6200EE` |
| **Frost Grey** | `#F4F5FA` | Operational app canvas, desaturated map backdrop, input wells |
| **Solar Orange** | `#FF783E` | Selective artistic accents and 3D city beacons (never generic errors) |
| **Deep Violet Ink** | `#140E2B` | Primary readable text on light surfaces |
| **Slate Violet** | `#4E4766` | Secondary descriptions & labels |
| **Whisper Lavender** | `#E4E2F0` | 1px borders and table hairlines |

### Semantic Assessment & Audit Palette (Accessible WCAG AA)
- **Verified / Compliant:** `#0D9488` (Text `#115E59` on `#CCFBF1`)
- **Pending Review:** `#D97706` (Text `#92400E` on `#FEF3C7`)
- **Flagged / Potential Discrepancy:** `#E11D48` (Text `#9F1239` on `#FFE4E6`)
- **Verified Violation (Assessor Confirmed):** `#5145F5` solid Hyper Indigo pill (distinct from automated `Potential Discrepancy`)
- **Unmapped / Missing Geometry:** `#475569` (Text `#1E293B` on `#E2E8F0`)

---

## 4. Typography System

| Role | Font Family | Weights | License | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display Headlines** | `Unbounded` | 600, 700, 800 | SIL OFL 1.1 | Welcome hero (`SMARTER CITIES. CLEARER DECISIONS.`), oversized statements |
| **Brand & Editorial** | `Syne` | 600, 700, 800 | SIL OFL 1.1 | `civic.atlas` logo, creative indices, operational section headings |
| **Application UI** | `Plus Jakarta Sans` | 400, 500, 600, 700 | SIL OFL 1.1 | Navigation, forms, drawers, modals, tables, tooltips |
| **Technical & GIS** | `Space Mono` | 400, 700 | SIL OFL 1.1 | Parcel IDs, coordinates, currency totals, ward codes |

---

## 5. Original Artwork, 3D Illustrations & Evidence Integrity

- **Seamless Vector & Isometric Art:** Isometric municipal city models, cadastral parcel planes, and beacon pins must float directly on `#6200EE` without dark rectangular borders or nested miniature UI screenshots. Use crisp inline SVG geometry where clean vector rendering prevents broken image assets (as demonstrated on Staff Login).
- **Non-Evidence Guardrail:** Artistic city illustrations are conceptual brand storytelling only and must **never** be represented as verified cadastral surveys, official tax records, or real satellite evidence.
- **Discrepancy vs Violation Language:** Automated flags must always be labeled **`Potential Discrepancy`** until an assessor confirms them through the Manual Verification Workflow (`Verified Violation`).
- **Synthetic Data Labeling:** Demo data must always display a visible `Synthetic Sample Dataset` indicator.
