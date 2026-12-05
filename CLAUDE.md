# CLAUDE.md

# LAGO – Project Instructions

## 1. Project Overview

LAGO is a personal budget tracking web application for managing income, expenses, budgets, and financial activities.

**Design:** Clean, modern, responsive interface with a dark navy and gold theme.

**Technologies:**

- HTML5
- CSS3
- Vanilla JavaScript (ES Modules)
- Chart.js
- Lucide Icons (CDN)
- LocalStorage

Do not add frameworks, libraries, or dependencies unless explicitly requested.

## 2. Development Principles

- Write clean, readable, beginner-friendly code.
- Keep solutions simple. Avoid unnecessary abstractions and complexity.
- Follow the existing project structure and coding style.
- Use meaningful names and reusable functions.
- Avoid duplicated code and unnecessary global variables.
- Keep HTML, CSS, and JavaScript separate.
- Preserve existing functionality.
- Do not modify unrelated files or add unrequested features.

## 3. CSS Guidelines

### Units

Use `rem` as the default unit for CSS measurements.

- Use `rem` for typography, spacing, gaps, sizing, and border radius.
- Use `%`, `fr`, `vw`, and `vh` when appropriate.
- Use `min()`, `max()`, and `clamp()` for flexible sizing when useful.
- Use `min-height: 100dvh` for viewport-based layouts when appropriate.
- Avoid unnecessary fixed widths and heights.
- A `1px` border is acceptable when needed.

Reuse existing CSS variables. Do not convert existing values unnecessarily if doing so could break the design.

### Styling

- Keep styles in external CSS files.
- Use existing color, spacing, and typography variables.
- Avoid unnecessary inline styles, duplicated rules, and excessive visual effects.
- Keep component spacing, alignment, and sizing consistent.
- Use Flexbox and CSS Grid for layouts.

## 4. Project Structure

Follow the existing structure. Create files only when needed.

```text
LAGO/
├── index.html
├── pages/
│   ├── dashboard.html
│   ├── transactions.html
│   ├── budgets.html
│   ├── categories.html
│   ├── reports.html
│   └── settings.html
├── components/
│   └── sidebar.txt
├── css/
│   ├── variables.css
│   ├── layout.css
│   └── components.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── utils.js
│   ├── dashboard.js
│   ├── transactions.js
│   ├── budgets.js
│   ├── categories.js
│   ├── reports.js
│   └── settings.js
├── assets/
├── CLAUDE.md
├── README.md
└── .gitignore
```

File responsibilities:

| File              | Responsibility                                |
| ----------------- | --------------------------------------------- |
| `app.js`          | App initialization, sidebar, navigation       |
| `storage.js`      | LocalStorage, data persistence, export/import |
| `utils.js`        | Shared formatting and helper functions        |
| `dashboard.js`    | Dashboard statistics and charts               |
| `transactions.js` | Transaction CRUD, filtering, forms            |
| `budgets.js`      | Budget CRUD and calculations                  |
| `categories.js`   | Category CRUD and forms                       |
| `reports.js`      | Reports, summaries, and charts                |
| `settings.js`     | Theme, currency, and data settings            |

Do not create empty files for future features. Explain proposed structural changes before implementing them.

## 5. Shared Components

- **Sidebar:** Stored in `components/sidebar.txt` and loaded through `fetch()` in `app.js`.
- **Header:** Currently included in each page. Keep its markup consistent.
- **Notifications:** Use `Utils.showNotification()` from `utils.js`.
- **Other components:** Reuse existing CSS and markup where appropriate.

Avoid introducing a complex component system or framework.

When loading shared components with `fetch()`, maintain compatibility with the local development server.

## 6. JavaScript Guidelines

- Use ES Modules and maintain consistent imports/exports.
- Keep each feature's logic in its corresponding JavaScript file.
- Keep functions focused on a single responsibility.
- Reuse existing utilities instead of duplicating logic.
- Validate and sanitize user input.
- Avoid unnecessary global variables.
- Do not put all application logic in `app.js`.

## 7. Data Management

- Keep LocalStorage operations centralized in `storage.js`.
- Use consistent data structures.
- Handle missing or invalid stored data safely.
- Validate input before saving.
- Never overwrite or clear existing user data without permission.
- Support data export and import through the existing storage and settings functionality.

### Data Structures

**Transaction**

```js
{
  id: string,
  type: 'income' | 'expense',
  categoryId: string,
  description: string,
  amount: number,
  date: string // YYYY-MM-DD
}
```

**Budget**

```js
{
  id: string,
  categoryId: string,
  amount: number,
  period: 'weekly' | 'monthly' | 'yearly'
}
```

**Category**

```js
{
  id: string,
  name: string,
  icon: string, // Lucide icon key
  color: string,
  type: 'income' | 'expense'
}
```

**Settings**

```js
{
  theme: 'dark' | 'light' | 'system',
  currency: 'PHP' | 'USD' | 'EUR' | 'GBP'
}
```

Use PHP (Philippine Peso) as the default currency. Keep currency formatting flexible through `Utils.formatCurrency()`.

## 8. Design Guidelines

Follow the existing design system in `css/variables.css`.

| Element              | Color     |
| -------------------- | --------- |
| Primary background   | `#0B1120` |
| Secondary background | `#111827` |
| Borders              | `#1F2937` |
| Hover                | `#374151` |
| Accent               | `#FBBF24` |
| Primary text         | `#F9FAFB` |
| Secondary text       | `#9CA3AF` |
| Success              | `#22C55E` |
| Danger               | `#EF4444` |

Design requirements:

- Maintain clear visual hierarchy and readable financial information.
- Use consistent colors, spacing, typography, and component styles.
- Keep icons consistent in size and stroke weight.
- Support dark and light themes through the existing `data-theme` system.
- Avoid unnecessary decoration and visual effects.

## 9. Responsive Design

Every page and component must work on desktop, tablet, and mobile.

### General Rules

- Use a mobile-first approach for new components.
- Preserve the existing desktop design.
- Use Flexbox and Grid for flexible layouts.
- Avoid fixed dimensions when content needs to grow.
- Prevent page-wide horizontal scrolling.
- Allow long text and user-generated content to wrap.
- Use `min-width: 0` when needed for flex and grid children.
- Reuse existing responsive styles.

### Breakpoints

Use these breakpoints as a guideline:

| Device       | Width                    |
| ------------ | ------------------------ |
| Small mobile | Below `30rem`            |
| Mobile       | `30rem` to below `48rem` |
| Tablet       | `48rem` to below `64rem` |
| Desktop      | `64rem` and above        |

Use `rem` for CSS media queries. Add breakpoints only when necessary.

### Component Behavior

**Sidebar**

- Desktop: Persistent sidebar with the existing width.
- Mobile and tablet: Collapsible drawer with a menu button and overlay.
- Close the drawer after navigation.
- Keep navigation usable with touch and keyboard.

**Cards and Dashboard**

- Use multiple columns when space allows.
- Stack cards on smaller screens when necessary.
- Prevent content and financial values from overflowing.

**Tables and Transactions**

- Preserve desktop table layouts.
- Use mobile-friendly transaction cards when appropriate.
- If a table must remain, place horizontal scrolling inside its container.
- Keep important information and actions accessible.

**Forms and Modals**

- Stack fields on smaller screens.
- Keep inputs and buttons within their containers.
- Prevent modals from exceeding the viewport.
- Allow modal content to scroll when necessary.

**Touch Interaction**

- Use comfortable tap targets.
- Do not rely only on hover effects.
- Provide clear focus, active, and disabled states.

### Responsive Verification

When modifying a page or component, check:

- Mobile: `375px` and `430px`
- Tablet: `768px`
- Desktop: `1024px` and `1440px`

Check for overflow, overlapping elements, broken layouts, unreadable text, and unusable controls.

Do not claim responsiveness has been verified unless it has actually been checked.

## 10. Development Workflow

For every task:

1. Inspect only the relevant files.
2. Understand the existing implementation.
3. Identify the files that need changes.
4. Reuse existing functions and components.
5. Implement only the requested changes.
6. Verify the affected functionality.

Additional rules:

- Work on one feature or task at a time.
- Do not implement future phases or unrequested features.
- Do not rewrite working code unnecessarily.
- Do not modify unrelated files.
- Do not install dependencies unless requested or necessary.
- Do not start development servers unless requested.
- Avoid unnecessary terminal commands and repeated file inspections.
- Explain why additional files need changes before modifying them.

## 11. Key Implementation Notes

- **Sidebar:** Loaded from `components/sidebar.txt` through `fetch()` in `app.js`.
- **Charts:** Use Chart.js. Destroy existing chart instances before recreating them.
- **Data updates:** Use the existing `lago-data-changed` custom event after data mutations.
- **Cross-tab updates:** Use the browser `storage` event.
- **Themes:** Apply themes through `data-theme` on the document element.
- **Currency:** Use `Utils.formatCurrency()` with PHP as the default.
- **Validation:** Use HTML validation attributes and existing JavaScript validation utilities.

Follow the existing implementation when making changes. Do not replace working systems without a clear reason.

## 12. Verification Rules

- Never open or launch a browser to inspect, test, preview, or verify the application.
- Never use browser automation, browser tools, or browser-based testing.
- Never open Live Server or start a development server.
- Do not perform automatic verification after completing a task.
- Do not run tests, builds, linting, or other verification commands unless explicitly requested.
- Do not perform additional file inspections after completing the requested changes.
- Do not run unnecessary terminal commands.
- Do not repeatedly check or recheck your implementation.
- After implementing the requested changes, stop immediately.
- Provide only a brief summary of the changes and modified files.

**Important:** Do not verify the result using a browser under any circumstances, even if you believe visual verification would be helpful. Only do so if the user explicitly requests it.

## Parallel Development Rules

When multiple Claude Code sessions work on LAGO simultaneously:

1. Each session must work only on its assigned files.
2. Do not modify files owned by another session without permission.
3. Do not modify shared utilities, storage, or application architecture unless assigned.
4. Before editing, inspect the relevant files and check for changes made by other sessions.
5. Do not overwrite, revert, or remove another session's changes.
6. If a task requires changes outside the assigned files, stop and explain what additional changes are needed.
7. Coordinate shared function names, HTML selectors, and data structures before implementing dependent changes.
8. Do not assume another session has completed its work.
9. Report modified files and any integration requirements when finished.
10. Avoid simultaneous Git commits or other Git operations that could conflict.
