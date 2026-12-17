# CIVIC ATLAS — Theme Studio Architecture & Security Report

**Component:** [ThemeStudio.tsx](frontend/src/components/settings/ThemeStudio.tsx)  
**Token Engine:** [themes.ts](frontend/src/lib/themes.ts)

---

## 1. Delivered Functionality
- **Default Behavior:** New visitors and cleared browser storage initialize to **`Obsidian & Copper` (`obsidian-copper`, Light operational surfaces, Obsidian hero/sidebar chrome)**.
- **6 Curated Visual Presets:**
  1. **Obsidian & Copper** *(Default)* — `#18181B` / `#B87333` / `#E7B98D` / `#D6D3D1` / `#F5F5F4`
  2. **Electric Violet** *(Legacy)* — `#6200EE` / `#5145F5` / `#FF783E` / `#DDD6FE` / `#F4F5FA`
  3. **Midnight Emerald** — `#0F172A` / `#1E293B` / `#059669` / `#6EE7B7`
  4. **Urban Blue** — `#1E293B` / `#0F172A` / `#2563EB` / `#93C5FD`
  5. **Forest & Ivory** — `#14281D` / `#1B3B2B` / `#2D6A4F` / `#B7E4C7`
  6. **Midnight Cyan** — `#09141A` / `#11222C` / `#0891B2` / `#67E8F9`
- **Appearance Modes:** Light, Dark, and System (`matchMedia('(prefers-color-scheme: dark)')` live listener).
- **Custom Palette & WCAG Guard:** Custom pickers + editable `#RRGGBB` inputs for Primary Brand, Navigation Rail, Accent, and Highlight Tint, paired with live `contrastRatio` scoring across 4 UI pairs and one-click `Use #...` accessible HEX recommendations whenever contrast drops below `4.5:1`.
- **Actions & Persistence:** Explicit `Apply Theme`, `Reset to Obsidian & Copper`, and persistent browser storage under `civic_atlas_preferences_v1` applied synchronously in [main.tsx](frontend/src/main.tsx) prior to React mount (zero flash of wrong theme, zero inline script CSP issues).

---

## 2. CSP & Input Security Validation
- Strictly compliant with production `Content-Security-Policy` (`script-src 'self'`): zero inline `<script>` blocks, zero `eval`, zero CSS string injection.
- `validateImportedThemeJson` enforces: `<= 8 KB` payload, explicit schema `civic-atlas-theme-v1`, known `presetId` enum, valid `mode` enum, strict `/^#[0-9A-Fa-f]{6}$/` validation per color key, and explicit rejection of `<script`, `javascript:`, `url(`, `http://`, or `https://` payloads.
