# LAGO Budget Tracker — Distinctive UI Design Doc

**Date:** 2026-11-26  
**Status:** Approved  
**Author:** Design Lead (Claude Code)

---

## Intent & Why

LAGO currently reads as a generic "SaaS card kit" — uniform rounded cards, soft grey shadows, bright accent colors applied indiscriminately. A financial dashboard has its own visual vernacular: ledger columns, running balances, period comparisons, variance indicators, allocation rings, cash-flow waterfalls. This design replaces templated patterns with **instrument-appropriate UI** where every pixel carries financial meaning.

---

## Goals

- **Distinctive identity** — recognizable as a financial tool at a glance
- **Information density without clutter** — ledger-appropriate density
- **Semantic color only** — gold = value/wealth, gain = growth, loss = decline; never decorative
- **Tabular figures everywhere** — monetary values align by design
- **One orchestrated entrance** — then instant, purposeful interaction feedback

---

## Non-Goals

- Visual parity with the current design (deliberate departure)
- Supporting every Chart.js default (we override for design coherence)
- Animation for animation's sake

---

## Anti-Goals (What This Is NOT)

- ❌ Gradient washes as decoration
- ❌ Uniform card radius/elevation everywhere
- ❌ "Accent" on buttons/links — gold is for **value**, not **action**
- ❌ All-caps labels, tracked-out eyebrows, middle-dot meta strings
- ❌ Bright mint green / bright red semantic colors
- ❌ Fade-slide-up on every section
- ❌ Rounded-everything (`border-radius: 12px` on all cards)

---

## Constraints

- Vanilla HTML/CSS/JS (ES Modules) — no framework
- Chart.js for charts — must override defaults via config
- Lucide Icons via CDN — keep, use purposefully
- LocalStorage persistence — unchanged
- 6 pages: Dashboard, Transactions, Budgets, Categories, Reports, Settings
- Shared sidebar component (`components/sidebar.txt`)
- Mobile-first responsive (375px, 430px, 768px, 1024px, 1440px)
- Dark/light theme via `data-theme` attribute

---

## Approaches Considered

| Approach | Trade-off | Decision |
|----------|-----------|----------|
| **Incremental polish** (tweak current tokens) | Low risk, but stays in "SaaS kit" territory | ❌ Rejected — doesn't solve core identity problem |
| **Full redesign with design system** | High effort, but cohesive distinctive result | ✅ **Chosen** — tokens + components + charts aligned |
| **Framework migration** (React/Vue) | Would solve structure but violates stack constraint | ❌ Rejected — explicit constraint: vanilla JS |

---

## Design Tokens

### Color Palette (11 tokens)

| Token | Hex | Role |
|-------|-----|------|
| `--ink` | `#0A0E17` | Deepest background — ledger paper at night |
| `--paper` | `#111927` | Card/surface background |
| `--rule` | `#1F2D3D` | Subtle borders, table rules, dividers |
| `--gold` | `#D4A843` | **Primary accent** — muted brass/gold (wealth/value) |
| `--gold-dim` | `#9D7E2E` | Hover/pressed states for gold |
| `--text` | `#E8EBF0` | Primary text — off-white with blue undertone |
| `--muted` | `#7A8494` | Secondary text, labels, placeholder |
| `--gain` | `#1E8A59` | Income/growth — deep emerald |
| `--gain-soft` | `#145333` | Income backgrounds (10% opacity) |
| `--loss` | `#B83A3A` | Expense/decline — deep crimson |
| `--loss-soft` | `#7A1F1F` | Expense backgrounds (10% opacity) |

**Light theme overrides** (via `[data-theme="light"]`):
- `--ink` → `#F8FAFC`
- `--paper` → `#FFFFFF`
- `--rule` → `#E2E8F0`
- `--text` → `#0F172A`
- `--muted` → `#64748B`
- `--gain-soft` → `#D1FAE5` (20% opacity)
- `--loss-soft` → `#FEE2E2` (20% opacity)

### Typography

| Role | Font |
|------|------|
| **Display / Numbers** | **JetBrains Mono** (Google Fonts) — tabular-nums |
| **UI / Body** | **IBM Plex Sans** (Google Fonts) — neutral, legible |

**Fluid Scale (clamp):**

| Token | Clamp Value | Use Case |
|-------|-------------|----------|
| `--text-2xs` | `clamp(0.625rem, 0.6rem + 0.125vw, 0.6875rem)` | Metadata, timestamps |
| `--text-xs` | `clamp(0.75rem, 0.72rem + 0.15vw, 0.8125rem)` | Labels, category names |
| `--text-sm` | `clamp(0.875rem, 0.84rem + 0.175vw, 0.9375rem)` | Body |
| `--text-base` | `clamp(1rem, 0.96rem + 0.2vw, 1.0625rem)` | Default |
| `--text-lg` | `clamp(1.125rem, 1.07rem + 0.275vw, 1.1875rem)` | Card titles |
| `--text-xl` | `clamp(1.375rem, 1.3rem + 0.375vw, 1.5rem)` | Section heads |
| `--text-2xl` | `clamp(1.75rem, 1.65rem + 0.5vw, 2rem)` | Page titles |
| `--text-3xl` | `clamp(2.5rem, 2.3rem + 1vw, 3rem)` | Hero numbers (balance) |

**Number formatting rule:** `font-variant-numeric: tabular-nums` on ALL monetary values. Always.

### Spacing Scale

| Token | Value |
|-------|-------|
| `--space-1` | `0.25rem` (4px) |
| `--space-2` | `0.5rem` (8px) |
| `--space-3` | `0.75rem` (12px) |
| `--space-4` | `1rem` (16px) |
| `--space-5` | `1.25rem` (20px) |
| `--space-6` | `1.5rem` (24px) |
| `--space-8` | `2rem` (32px) |
| `--space-10` | `2.5rem` (40px) |
| `--space-12` | `3rem` (48px) |

### Border Radius

| Token | Value | Use |
|-------|-------|-----|
| `--radius-sm` | `4px` | Chips, badges, inputs |
| `--radius-md` | `8px` | Cards, modals, dropdowns |
| `--radius-lg` | `12px` | Primary modals, floating panels |
| `--radius-full` | `9999px` | Pills, avatar, progress tracks |

### Elevation (Shadows)

| Token | Value | Use |
|-------|-------|-----|
| `--elevation-1` | `0 1px 2px rgba(0,0,0,.3), 0 1px 1px rgba(0,0,0,.2)` | Inline elements, chips, table rows |
| `--elevation-2` | `0 4px 8px rgba(0,0,0,.35), 0 2px 4px rgba(0,0,0,.2)` | Cards, modals, dropdowns |
| `--elevation-3` | `0 12px 24px rgba(0,0,0,.4), 0 4px 8px rgba(0,0,0,.25)` | Primary modals, floating panels |

### Transitions

| Token | Value |
|-------|-------|
| `--transition-fast` | `120ms ease` |
| `--transition-base` | `200ms ease` |
| `--transition-slow` | `300ms ease` |

### Layout Constants

| Token | Value |
|-------|-------|
| `--header-height` | `64px` |
| `--sidebar-width` | `260px` |
| `--sidebar-collapsed-width` | `72px` |
| `--max-content-width` | `1400px` |

---

## Layout Concept — "Ledger Spread"

**Desktop (≥1024px):**
```
┌─────────────────────────────────────────────────────────────────────┐
│  Sidebar (260px fixed)  │  Main: 3-column CSS Grid                  │
│  ─────────────────────  │  ┌─────────┬─────────┬─────────────────┐  │
│  Logo                   │  │ Stat    │ Stat    │  Allocation     │  │
│  Nav (6 items)          │  │ Income  │ Expense │  Ring (donut)   │  │
│  User/Settings          │  │  Tile   │  Tile   │                 │  │
│                         │  ├─────────┴─────────┴─────────────────┤  │
│                         │  │  Cash Flow Bars (7-day grouped bar)  │  │
│                         │  │  ──────────────────────────────────  │  │
│                         │  │  Recent Transactions (ledger table)  │  │
│                         │  └─────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

**Tablet (768-1023px):** 2-column grid. Stat tiles 2×2. Charts full-width.

**Mobile (<768px):** Single column. Stat tiles become **compact chips** (inline-flex). Charts full-width. Transactions become **card rows** (not table).

**Alignment:** Left-aligned for all content. Numbers right-aligned within their containers. Monospace columns align by design.

---

## Component Specifications

### 1. Header — "Ledger Header"
- Height: `--header-height` (64px)
- Background: `rgba(var(--paper-rgb), 0.9)` with `backdrop-filter: blur(12px)`
- Bottom border: `1px solid var(--rule)`
- Page title: `--text-2xl`, `--font-display` (JetBrains Mono), `--text`
- Right side: theme toggle, currency selector as **segmented control**

### 2. Sidebar — "Navigation Rail"
- Width: `--sidebar-width` (260px desktop), collapsed to icon-only on mobile
- Background: `var(--ink)`
- Border-right: `1px solid var(--rule)`
- Logo: `--text-xl`, `--font-display`, `--gold`
- Nav items: `--text-sm`, `--font-ui`, `--muted` default → `--text` hover → `--gold` active
- **Active state:** Left border `3px solid var(--gold)` (not background highlight)
- Mobile: Drawer with overlay, closes on navigation

### 3. Stat Tiles — "Ledger Tiles"
```
┌─────────────────────────────────────┐
│                                     │
│  ₱ 125,430.00                      │ ← JetBrains Mono, text-3xl, tabular-nums
│                                     │
│  TOTAL INCOME                      │ ← IBM Plex Sans, text-xs, uppercase,
│                                     │     tracking: 0.08em, --muted
└─────────────────────────────────────┘
```
- Background: `linear-gradient(135deg, var(--paper) 0%, var(--ink) 100%)`
- Border: `1px solid var(--rule)`
- Radius: `--radius-md` (8px)
- Padding: `--space-5` (20px)
- **No icon, no colored top borders** — color signals are communicated through value text only (gold/gain/loss)
- All stat values use `color: var(--primary-text)` for consistency

> **Rule:** Never use colored top borders on stat tiles/cards. Semantic color belongs in value text, not decorative borders.

### 4. Allocation Ring — "Expense Donut"
- Chart.js doughnut, stroke width: `8px`, segment gap: `2px`
- Center: Total expenses in JetBrains Mono `--text-2xl`
- Colors: Category-defined (from category CRUD)
- Legend: **Inline chips below chart** — `Category · ₱Amount · XX%`
- No side-panel legend

### 5. Cash Flow Bars — "Income vs Expense"
- Chart.js grouped bar (not stacked)
- 7 days (Mon-Sun labels)
- Income: `--gain` border, `--gain-soft` fill
- Expense: `--loss` border, `--loss-soft` fill
- Border radius: `4px` top corners only
- Y-axis: Currency formatted via `Utils.formatCurrency`
- Legend: Inline, `--text-xs`, `--muted`

### 6. Transaction Table — "Ledger Rows"
**Desktop:**
- `border-collapse: separate`, `border-spacing: 0 4px` (row gaps = elevation-1)
- Columns: Date | Description | Category | Amount
- Amount: JetBrains Mono, `--text-base`, right-aligned, signed (+/-)
- Hover: Background `var(--paper)`, left border `3px solid var(--gold)`
- Row: `--elevation-1`, radius `--radius-sm`

**Mobile (<768px):**
- Stacked cards, each = one transaction
- Layout: Icon + Description/Category/Date (stacked) | Amount (right, monospace)
- Swipe actions: Edit/Delete (future enhancement)

### 7. Budget Cards — "Variance Bars"
- Track: `--rule`, height `8px`, radius `--radius-full`
- Fill: `--gain` (≤80%), `--gold` (80-100%), `--loss` (>100%)
- Label: `Spent ₱X / ₱Y (Z%)` — all JetBrains Mono `--text-xs`
- Header: Category icon (colored) + Name + Period badge
- Actions: Edit/Delete icons on hover

### 8. Forms & Modals
- Modal: `--elevation-3`, radius `--radius-lg`, max-width `480px`
- Overlay: `rgba(0,0,0,.6)`, backdrop-filter `blur(4px)`
- Inputs: `--paper` background, `--rule` border, `--radius-sm`
- Focus: `2px solid var(--gold)`, no outline
- Labels: `--text-xs`, `--muted`, uppercase, tracking `0.05em`
- Buttons:
  - Primary: `--ink` background, `--gold` text, `--gold` border
  - Primary hover: `--gold` background, `--ink` text
  - Secondary: `--paper` background, `--text` text, `--rule` border
  - Danger: `--loss-soft` background, `--loss` text, `--loss` border

### 9. Category Management
- Icon picker: Lucide icons in grid, `--text-lg`, `--muted` → `--gold` selected
- Color swatches: 12 predefined (including `--gold`, `--gain`, `--loss` + 9 neutrals)
- Selected: `3px solid var(--gold)` outline, offset `2px`

---

## Motion Specification

### Page Load (Once Per Session)
```
1. Sidebar: slideX(-100% → 0), 300ms ease-out
2. Header: fade(0 → 1), 200ms ease
3. Stat tiles: stagger (fade + translateY(16px → 0)), 150ms each, 100ms delay
4. Charts: animate from center (Chart.js built-in), 600ms ease-out
5. Transaction rows: stagger fade-up, 50ms each
```
Respects `prefers-reduced-motion` — instant if enabled.

### Interaction Responses (<150ms)
| Interaction | Response |
|-------------|----------|
| Button press | `transform: scale(0.98)` |
| Row hover | Background shift, left border appear |
| Modal open | Fade(0→1) + Scale(0.95→1), 200ms |
| Tab switch | Cross-fade 150ms |
| Input focus | Border color transition 120ms |

**No hover transitions on static cards.** Only where it signals interactivity.

---

## Chart.js Override Standards

All charts must:
1. Use CSS custom properties via `getComputedStyle()` for colors
2. Font: `getComputedStyle(document.documentElement).getPropertyValue('--font-display')` for numbers, `--font-ui` for labels
3. Grid lines: `--rule`
4. Tooltip: `--paper` background, `--rule` border, `--text` title, `--muted` body
5. Legend: `--muted`, `--font-ui`, `usePointStyle: true`, `pointStyle: 'circle'`
6. Animation: `{ duration: 600, easing: 'easeOutQuart' }` (respects reduced motion)

---

## Implementation Phases

| Phase | Files | Deliverable |
|-------|-------|-------------|
| **1. Tokens & Base** | `css/variables.css`, `css/layout.css` | Palette, type, elevation, scrollbars, focus, header, main layout |
| **2. Header & Sidebar** | `css/components.css`, `components/sidebar.txt` | Ledger header, nav rail with gold active border |
| **3. Dashboard** | `css/components.css`, `js/dashboard.js` | Ledger tiles, allocation ring, cash flow bars, ledger table |
| **4. Transactions** | `css/components.css`, `js/transactions.js` | Ledger table → mobile cards, filter chips |
| **5. Budgets** | `css/components.css`, `js/budgets.js` | Variance bars, modal styling |
| **6. Categories** | `css/components.css`, `js/categories.js` | Icon picker, color swatches |
| **7. Reports** | `css/components.css`, `js/reports.js` | Category pie → allocation ring, trend line |
| **8. Settings** | `css/components.css`, `js/settings.js` | Theme toggle, segmented currency selector |

---

## Verification Checklist (Per Phase)

- [ ] No console errors
- [ ] Dark/light theme works
- [ ] Responsive at 375px, 430px, 768px, 1024px, 1440px
- [ ] All monetary values use tabular-nums (JetBrains Mono)
- [ ] Charts render with CSS variable colors
- [ ] `prefers-reduced-motion` respected
- [ ] Focus visible on all interactive elements
- [ ] No horizontal scroll on mobile
- [ ] Sidebar drawer works on mobile
- [ ] LocalStorage persistence unchanged

---

## Builder Decisions (My Calls)

1. **JetBrains Mono + IBM Plex Sans** — loaded via Google Fonts preconnect in HTML
2. **CSS custom properties for all colors** — Chart.js reads via `getComputedStyle()`
3. **No CSS framework** — pure CSS with design tokens
4. **Phase 1 commits tokens + base layout** — subsequent phases build on stable foundation
5. **Inline chart legends** — not side panels, saves horizontal space
6. **Segmented control for currency** — not dropdown, more financial-app appropriate

---

## Open Questions (None — All Resolved)

All design decisions approved. Ready for implementation.