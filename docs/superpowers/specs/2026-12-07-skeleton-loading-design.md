# Skeleton Screen Loading — Design Doc

## Intent
Add skeleton loading states to all LAGO pages so users see immediate structure while data renders. Uses HTML-first approach with CSS shimmer animation tied to existing theme variables.

## Approach Chosen
**HTML-first skeletons** — placeholders written in each page's HTML, hidden via JS when real content renders. Shimmer uses `--rule` / `--hover` variables for theme-aware animation.

## Rules

### 1. Skeleton Markup Pattern
Each content block gets a `.skeleton` wrapper mirroring real structure:
```html
<div class="stat-card skeleton" id="balance-skeleton">
  <div class="skeleton-line"></div>
  <div class="skeleton-line short"></div>
</div>
```

### 2. CSS (in `css/components.css`)
```css
.skeleton {
  background: var(--paper);
  border: 1px solid var(--rule);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.skeleton-line {
  height: 1rem;
  background: linear-gradient(90deg, var(--rule) 25%, var(--hover) 50%, var(--rule) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
  margin: var(--space-2) var(--space-3);
}

.skeleton-line.short { width: 60%; }

@keyframes shimmer {
  to { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-line { animation: none; background: var(--rule); }
}
```

### 3. Toggle Pattern (in each page JS)
```js
function hideSkeletons() {
  document.querySelectorAll('.skeleton').forEach(el => el.style.display = 'none');
}
document.addEventListener('DOMContentLoaded', () => {
  // ... render logic ...
  hideSkeletons();
});
```

### 4. Chart Canvas Skeletons
Wrap canvas in `.chart-container` with same aspect ratio:
```html
<div class="chart-container">
  <h2>Expense Overview</h2>
  <div class="chart-skeleton" id="expense-chart-skeleton" style="aspect-ratio: 16/9;"></div>
  <canvas id="expense-chart" style="display: none;"></canvas>
</div>
```
JS shows canvas, hides skeleton after chart renders.

### 5. Transaction List Skeleton
```html
<div class="transaction-list skeleton" id="transactions-skeleton">
  <div class="skeleton-txn"></div>
  <div class="skeleton-txn"></div>
  <div class="skeleton-txn"></div>
</div>
```
```css
.skeleton-txn {
  display: flex; gap: var(--space-3); padding: var(--space-3);
  background: var(--paper); border-bottom: 1px solid var(--rule);
}
.skeleton-txn > div { background: linear-gradient(90deg, var(--rule) 25%, var(--hover) 50%, var(--rule) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
.skeleton-txn .txn-icon { width: 2.5rem; height: 2.5rem; border-radius: var(--radius-full); }
.skeleton-txn .txn-info { flex: 1; }
.skeleton-txn .txn-info .skeleton-line { height: 0.875rem; margin: 0 0 var(--space-1); }
.skeleton-txn .txn-amount { width: 5rem; text-align: right; }
```

### 6. Sidebar / Bottom Nav Skeletons (optional)
Add to `components/sidebar.txt` and `components/bottom-nav.txt` if fetch delay visible.

## Pages to Update
- `index.html` — Full dashboard skeleton (entry point, shows while dashboard.html loads)
- `pages/dashboard.html` — Stat cards, charts, transaction list (skeletons hidden by JS after render)
- `pages/transactions.html` — Filter bar, tabs, transaction lists
- `pages/budgets.html` — Overview card, budget cards with progress bars
- `pages/categories.html` — Tabs, category grid
- `pages/reports.html` — Stat cards, charts, breakdown list, trend chart
- `pages/settings.html` — Settings sections, grid items

## Non-Goals
- No spinner overlay on full page
- No progressive hydration / streaming
- No new dependencies
- No changes to `app.js` init flow (sidebar/nav fetch stays as-is)

## Constraints
- Must work in both dark (`--ink`/`--paper`) and light themes via CSS variables
- Must respect `prefers-reduced-motion`
- Must not cause layout shift when swapping skeleton → real content
- Chart skeletons must match canvas aspect ratio (16/9 default)
- All new CSS in `css/components.css` (shared)