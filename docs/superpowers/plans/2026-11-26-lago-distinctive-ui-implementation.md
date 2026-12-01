# LAGO Distinctive UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform LAGO from a generic "SaaS card kit" into a distinctive financial dashboard with ledger-appropriate visual identity, tabular-nums everywhere, semantic color only, and meaningful elevation.

**Architecture:** Phased CSS token → base layout → component → page implementation. Each phase builds on stable tokens. Chart.js configs updated to consume CSS custom properties via `getComputedStyle()`. All monetary values use JetBrains Mono with `font-variant-numeric: tabular-nums`.

**Tech Stack:** Vanilla HTML/CSS/JS (ES Modules), Chart.js, Lucide Icons (CDN), LocalStorage, Google Fonts (JetBrains Mono, IBM Plex Sans)

**Spec:** `docs/superpowers/specs/2026-11-26-lago-distinctive-ui-design.md`

---

## Global Constraints

- No frameworks, no new dependencies beyond existing (Chart.js, Lucide, Google Fonts)
- 6 pages: Dashboard, Transactions, Budgets, Categories, Reports, Settings
- Shared sidebar via `components/sidebar.txt` loaded by `app.js`
- Mobile-first responsive: 375px, 430px, 768px, 1024px, 1440px
- Dark/light theme via `data-theme` on `<html>`
- Preserve all existing functionality (CRUD, filtering, persistence, charts)
- **Fix:** Desktop content overflow — main content padding-top must account for fixed header height

---

## Review Focus

| Input / Condition | Expected Behavior | Owner Task |
|-------------------|-------------------|------------|
| `prefers-reduced-motion: reduce` | All entrance animations disabled; instant state changes | Task 1 (tokens) + Task 3 (dashboard) |
| Mobile viewport (<768px) | No horizontal scroll; sidebar drawer works; stat tiles become chips; transactions become cards | Task 2 (layout) + Task 4 (transactions) |
| Dark ↔ Light theme toggle | All colors switch via CSS variables; charts re-render with new colors | Task 1 (tokens) + Tasks 3-8 (charts) |
| Tabular numbers (JetBrains Mono) | All ₱ amounts align vertically in columns | Task 1 (fonts) + all component tasks |
| Chart.js re-render on theme change | Charts destroy/recreate with new CSS variable colors | Task 3 (dashboard) + Task 7 (reports) |

---

## File Map

| File | Responsibility | Phases |
|------|----------------|--------|
| `css/variables.css` | Design tokens (color, type, spacing, radius, elevation, transitions) | 1 |
| `css/layout.css` | Base styles, header, main layout, scrollbars, focus, responsive grid | 1-2 |
| `css/components.css` | All component styles (tiles, tables, charts, modals, forms, etc.) | 2-8 |
| `components/sidebar.txt` | Sidebar markup (logo, nav, user) | 2 |
| `js/dashboard.js` | Dashboard charts (allocation ring, cash flow bars, ledger table) | 3 |
| `js/transactions.js` | Transaction table/cards, filters | 4 |
| `js/budgets.js` | Budget variance bars, modal | 5 |
| `js/categories.js` | Category CRUD, icon picker, color swatches | 6 |
| `js/reports.js` | Category pie, trend line, breakdown table | 7 |
| `js/settings.js` | Theme toggle, currency segmented control | 8 |
| `index.html` + 6 pages | Font preconnect, CSS/JS imports | 1 |

---

## Phase 1: Tokens & Base Layout

### Task 1: Design Tokens — `css/variables.css`

**Files:**
- Modify: `css/variables.css` (complete rewrite)

**Interfaces:**
- Produces: All `--color-*`, `--font-*`, `--text-*`, `--space-*`, `--radius-*`, `--elevation-*`, `--transition-*`, `--layout-*` custom properties consumed by `layout.css`, `components.css`, and all JS chart configs

- [ ] **Step 1: Write the failing test** — Visual verification: open any page, verify CSS variables exist in DevTools
- [ ] **Step 2: Replace `css/variables.css` with complete token system** per spec:
  - 11 color tokens (ink, paper, rule, gold, gold-dim, text, muted, gain, gain-soft, loss, loss-soft)
  - Light theme overrides via `[data-theme="light"]`
  - 2 font families: `--font-display: 'JetBrains Mono'`, `--font-ui: 'IBM Plex Sans'`
  - 8 fluid text sizes via `clamp()`
  - 9 spacing tokens
  - 4 border radius tokens
  - 3 elevation tokens
  - 3 transition tokens
  - 4 layout constants (header-height, sidebar-width, etc.)
- [ ] **Step 3: Add `@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap')`** at top
- [ ] **Step 4: Verify** — Open dashboard, check computed styles in DevTools for all tokens
- [ ] **Step 5: Commit** `feat(design): complete design token system in variables.css`

---

### Task 2: Base Layout & Header — `css/layout.css`, `components/sidebar.txt`

**Files:**
- Modify: `css/layout.css` (complete rewrite)
- Modify: `components/sidebar.txt` (update markup for new nav style)

**Interfaces:**
- Consumes: All tokens from Task 1
- Produces: Global base styles, header, main content area, sidebar structure, scrollbar styles, focus-visible

- [ ] **Step 1: Rewrite `css/layout.css`** per spec:
  - `* { box-sizing: border-box }`
  - Fluid base font-size (16px desktop, 15px mobile)
  - Body: `--font-ui`, `--ink` background, `--text` color, `min-height: 100vh`
  - Typography scale using `--text-*` tokens, `--font-display` for headings
  - Focus-visible: `2px solid var(--gold)`, `outline-offset: 2px`
  - Header: fixed, `--header-height`, backdrop-blur, `--paper` at 90% opacity, bottom border `--rule`
  - **FIX:** Main content `padding-top: calc(var(--header-height) + var(--space-6))` — prevents overflow under header
  - Desktop (≥768px): Flex layout, sidebar fixed left, main flex:1 with `margin-left: var(--sidebar-width)`, `max-width: calc(100vw - var(--sidebar-width))`
  - Mobile (<768px): Single column, main full width, padding `--space-4`
  - Custom scrollbars: `--rule` thumb, `--paper` track, `--gold` active
  - `@media (prefers-reduced-motion: reduce)` — disable transitions/animations
- [ ] **Step 2: Update `components/sidebar.txt`** markup:
  - Logo: `--font-display`, `--text-xl`, `--gold`
  - Nav items: `<a>` with `data-page`, `--text-sm`, `--muted` default, `--text` hover, `--gold` active
  - **Active indicator:** `border-left: 3px solid var(--gold)` (not background)
  - User section: theme toggle button, currency segmented control placeholder
- [ ] **Step 3: Verify** — Open all 6 pages at 1440px, 1024px, 768px, 430px, 375px:
  - No content under header
  - Sidebar persistent on desktop, drawer on mobile
  - No horizontal scroll
  - Focus visible on all interactive elements
- [ ] **Step 4: Commit** `feat(layout): base layout, header, sidebar with ledger styling`

---

## Phase 2: Core Components — `css/components.css`

### Task 3: Dashboard Components — Stat Tiles, Allocation Ring, Cash Flow Bars, Ledger Table

**Files:**
- Modify: `css/components.css` (add dashboard component styles)
- Modify: `js/dashboard.js` (update chart configs to use CSS variables)

**Interfaces:**
- Consumes: Tokens from Task 1, layout from Task 2
- Produces: `.stat-tile`, `.allocation-ring`, `.cash-flow-bars`, `.ledger-table`, `.ledger-row`, `.transaction-item` styles; Chart.js configs reading CSS variables

- [ ] **Step 1: Add dashboard component styles to `css/components.css`**:
  - **`.stat-tile`**: Gradient background, `--rule` border, `--radius-md`, `--space-5` padding, 3px top border (semantic: gold/gain/loss), no icon
  - **`.stat-tile__value`**: `--font-display`, `--text-3xl`, `tabular-nums`, `--text`
  - **`.stat-tile__label`**: `--font-ui`, `--text-xs`, uppercase, `letter-spacing: 0.08em`, `--muted`
  - **Dashboard grid**: `display: grid`, `grid-template-columns: repeat(3, 1fr)`, `gap: var(--space-5)`
    - Mobile: `grid-template-columns: 1fr` + `.stat-tile--compact` (inline-flex, reduced padding)
  - **`.allocation-ring`**: Chart container, aspect-ratio 1/1, max-width 320px, margin auto
  - **`.cash-flow-bars`**: Chart container, height 280px
  - **`.ledger-table`**: `border-collapse: separate`, `border-spacing: 0 4px`, width 100%
  - **`.ledger-row`**: `--elevation-1`, `--radius-sm`, `--paper` background
  - **`.ledger-row:hover`**: `--paper` background, `border-left: 3px solid var(--gold)`
  - **`.ledger-cell--amount`**: `--font-display`, `--text-base`, `tabular-nums`, `text-align: right`
  - **Mobile transactions**: `.transaction-card` stacked layout
- [ ] **Step 2: Update `js/dashboard.js` chart configs**:
  - **Expense chart (doughnut → allocation ring)**: `borderWidth: 0`, `spacing: 2`, `cutout: '70%'`, center plugin for total
  - **Income/Expense chart (bar → grouped)**: `borderRadius: 4`, `borderSkipped: false`, colors via `getComputedStyle()` for `--gain`, `--gain-soft`, `--loss`, `--loss-soft`
  - **Both charts**: Font via `getComputedStyle('--font-display')`/`--font-ui`, grid `--rule`, tooltip `--paper`/`--rule`/`--text`/`--muted`, legend `--muted`/`--font-ui`/`usePointStyle: circle`
  - **Animation**: `{ duration: 600, easing: 'easeOutQuart' }` respecting `prefers-reduced-motion`
- [ ] **Step 3: Verify** — Dashboard at all breakpoints:
  - 3 stat tiles desktop, compact chips mobile
  - Allocation ring shows center total
  - Cash flow bars grouped (not stacked), 7 days
  - Ledger table rows with gaps, hover state, amounts aligned
  - Charts re-render on theme toggle
- [ ] **Step 4: Commit** `feat(dashboard): ledger tiles, allocation ring, cash flow bars, ledger table`

---

### Task 4: Transactions Page — Ledger Table + Mobile Cards

**Files:**
- Modify: `css/components.css` (add transaction-specific styles)
- Modify: `js/transactions.js` (update rendering for new markup)

**Interfaces:**
- Consumes: Tokens, layout, dashboard table styles
- Produces: Filter chips, mobile transaction cards, pagination

- [ ] **Step 1: Add transaction styles to `css/components.css`**:
  - **Filter bar**: `.filter-chips` — `display: flex`, `gap: var(--space-2)`, `flex-wrap: wrap`
  - **`.filter-chip`**: `--radius-full`, `--paper` bg, `--rule` border, `--text-xs`, `--muted`
  - **`.filter-chip.active`**: `--gold` border, `--gold` text, `--gold` bg at 10%
  - **Desktop table**: Extends `.ledger-table` with Category column
  - **Mobile cards**: `.transaction-card` — `--elevation-1`, `--radius-md`, `--space-4` padding
    - Layout: Icon (colored) + Description/Category/Date (stacked) | Amount (right, monospace, signed)
    - Income: `--gain` amount, Expense: `--loss` amount
- [ ] **Step 2: Update `js/transactions.js` render functions**:
  - Desktop: Render `<table>` with `.ledger-table` classes
  - Mobile: Render `.transaction-card` divs
  - Filter chips: All/Income/Expense + Category pills
  - Amount formatting: `Utils.formatCurrency()` with `+`/`-` prefix, JetBrains Mono via CSS
- [ ] **Step 3: Verify** — Transactions page at all breakpoints:
  - Desktop: Full table with filters, hover rows, aligned amounts
  - Mobile: Stacked cards, filter chips scroll horizontally
  - CRUD (add/edit/delete) works, modal styled
- [ ] **Step 4: Commit** `feat(transactions): ledger table, mobile cards, filter chips`

---

### Task 5: Budgets Page — Variance Bars

**Files:**
- Modify: `css/components.css` (budget card styles)
- Modify: `js/budgets.js` (render variance bars, modal)

**Interfaces:**
- Consumes: Tokens, layout
- Produces: `.budget-card`, `.variance-bar`, modal styles

- [ ] **Step 1: Add budget styles to `css/components.css`**:
  - **`.budget-card`**: `--elevation-2`, `--radius-md`, `--paper` bg, `--rule` border, `--space-5` padding
  - **Header**: Category icon (colored `--space-3` size) + Name + Period badge (`.badge` — `--radius-full`, `--text-2xs`)
  - **`.variance-bar`**: Height 8px, `--radius-full`, `--rule` track
    - Fill: `--gain` (≤80%), `--gold` (80-100%), `--loss` (>100%)
    - Transition: `width 600ms ease-out`
  - **Label**: `Spent ₱X / ₱Y (Z%)` — `--font-display`, `--text-xs`, `--muted`
  - **Modal**: Reuse `.modal` from Task 3 patterns
- [ ] **Step 2: Update `js/budgets.js`**:
  - Render variance bar with dynamic color based on percentage
  - Label uses `Utils.formatCurrency()` with tabular-nums via CSS
  - Modal form styled with new input/button styles
- [ ] **Step 3: Verify** — Budgets page:
  - Variance bars color-shift at 80%/100%
  - Amounts align (tabular-nums)
  - Modal works, styled consistently
- [ ] **Step 4: Commit** `feat(budgets): variance bars with semantic color thresholds`

---

### Task 6: Categories Page — Icon Picker, Color Swatches

**Files:**
- Modify: `css/components.css` (category grid, picker styles)
- Modify: `js/categories.js` (render pickers)

**Interfaces:**
- Consumes: Tokens, layout
- Produces: `.icon-grid`, `.color-swatch`, `.category-card`

- [ ] **Step 1: Add category styles to `css/components.css`**:
  - **`.category-card`**: `--elevation-1`, `--radius-md`, `--paper` bg, `--space-4` padding
  - **Icon preview**: `--text-2xl`, category color
  - **`.icon-grid`**: `display: grid`, `grid-template-columns: repeat(8, 1fr)`, `gap: var(--space-2)`
    - Items: `--text-lg`, `--muted`, `--radius-sm`, `--paper` bg
    - Selected: `outline: 2px solid var(--gold)`, `outline-offset: 2px`
  - **`.color-swatch`**: 32×32px, `--radius-sm`, border `--rule`
    - Selected: `outline: 2px solid var(--gold)`, `outline-offset: 2px`
    - Predefined: `--gold`, `--gain`, `--loss` + 9 neutrals
- [ ] **Step 2: Update `js/categories.js`**:
  - Render icon grid from `Utils.iconMap`
  - Render color swatches from predefined array
  - Selection state managed via outline
- [ ] **Step 3: Verify** — Categories page:
  - Icon grid scrollable, selection visible
  - Color swatches include semantic colors
  - CRUD works
- [ ] **Step 4: Commit** `feat(categories): icon picker, color swatches with gold outline`

---

### Task 7: Reports Page — Allocation Ring + Trend Line

**Files:**
- Modify: `css/components.css` (report chart containers)
- Modify: `js/reports.js` (update chart configs)

**Interfaces:**
- Consumes: Tokens, layout, dashboard chart patterns
- Produces: Category allocation ring, trend line chart, breakdown table

- [ ] **Step 1: Add report styles to `css/components.css`**:
  - **Summary tiles**: Reuse `.stat-tile` (4 tiles: Income, Expenses, Savings, Savings Rate)
  - **Chart containers**: Same sizing as dashboard
  - **Breakdown table**: Extends `.ledger-table` with % and Count columns
- [ ] **Step 2: Update `js/reports.js` chart configs**:
  - **Category chart (pie → allocation ring)**: Same as dashboard allocation ring — `cutout: '70%'`, center total, inline legend chips
  - **Trend chart (line)**: `--gain`/`--gain-soft` income, `--loss`/`--loss-soft` expense, `--rule` grid, currency Y-axis, `tension: 0.3`, point radius 4/6 hover
  - **Both**: Fonts, tooltips, legends via `getComputedStyle()` per spec
  - **Period selector**: Segmented control (Week/Month/Quarter/Year/Custom)
- [ ] **Step 3: Verify** — Reports page:
  - Allocation ring matches dashboard style
  - Trend line smooth, points on hover, currency Y-axis
  - Breakdown table amounts aligned
  - Period selector updates charts
  - Theme toggle re-renders charts
- [ ] **Step 4: Commit** `feat(reports): allocation ring, trend line, breakdown table`

---

### Task 8: Settings Page — Theme Toggle, Currency Segmented Control

**Files:**
- Modify: `css/components.css` (settings sections, segmented control)
- Modify: `js/settings.js` (wire up new controls)

**Interfaces:**
- Consumes: Tokens, layout
- Produces: `.settings-section`, `.segmented-control`, theme/currency persistence

- [ ] **Step 1: Add settings styles to `css/components.css`**:
  - **`.settings-section`**: `--elevation-2`, `--radius-lg`, `--paper` bg, `--space-6` padding
  - **`.segmented-control`**: `display: inline-flex`, `--radius-md`, `--rule` border, overflow hidden
  - **`.segment`**: `--paper` bg, `--text-sm`, `--text`, no border
  - **`.segment.active`**: `--gold` bg, `--ink` text
  - **Theme toggle**: Two segments (Dark/Light) with icons
  - **Currency selector**: Four segments (PHP/USD/EUR/GBP)
- [ ] **Step 2: Update `js/settings.js`**:
  - Theme toggle: Set `data-theme` on `<html>`, persist to LocalStorage, dispatch `lago-data-changed`
  - Currency selector: Update `Storage.settings.currency`, persist, dispatch event
  - On load: Initialize segmented controls from stored values
  - Charts on other pages: Listen for `lago-data-changed` → re-render (already exists)
- [ ] **Step 3: Verify** — Settings page:
  - Theme toggle switches instantly, persists, charts update
  - Currency selector changes format, persists
  - All controls keyboard accessible, focus visible
- [ ] **Step 4: Commit** `feat(settings): segmented controls for theme and currency`

---

## Final Verification

- [ ] All 6 pages render without console errors
- [ ] Dark/light theme works everywhere (including charts)
- [ ] Responsive at 375px, 430px, 768px, 1024px, 1440px — no horizontal scroll
- [ ] All monetary values use JetBrains Mono + `tabular-nums`
- [ ] Charts re-render on theme change
- [ ] `prefers-reduced-motion` respected (instant transitions)
- [ ] Focus visible on every interactive element
- [ ] Sidebar drawer works on mobile, closes on nav
- [ ] LocalStorage persistence unchanged
- [ ] Content does not overflow under header (desktop fix verified)

---

## Execution Recommendation

**Subagent-driven** — 8 tasks with clear interfaces, each independently verifiable. Tasks 3-8 depend on Task 1-2 tokens/layout but can be executed sequentially with reviewer gates. A mistake in token system (Task 1) would cascade; independent review per task catches this early.