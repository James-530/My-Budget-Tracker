# AGENTS.md

## Project

- Static HTML/CSS website.
- Site language: en.

## Development

- Open `index.html` with Live Server or press F5 to preview locally.
- Edit HTML and CSS directly; no compilation step required.

## File structure

- HTML files: `index.html`, `pages/budgets.html`, `pages/categories.html`, `pages/dashboard.html`, `pages/reports.html`, `pages/settings.html`, `pages/transactions.html`
- CSS files: `css/budgets.css`, `css/categories.css`, `css/components.css`, `css/dashboard.css`, `css/layout.css`, `css/reports.css`, `css/settings.css`, `css/transactions.css`, `css/variables.css`
- Scripts: `js/app.js`, `js/budgets.js`, `js/categories.js`, `js/dashboard.js`, `js/reports.js`, `js/settings.js`, `js/storage.js`, `js/transactions.js`, `js/utils.js`

## Source entry points

- `index.html` (29 lines) — loads scripts.

## Related instruction files

- Also check `CLAUDE.md`, `DESIGN.md` when the task touches matching tooling or design behavior.

## Key Conventions

- Navigation uses anchor links to `#section-id` within `index.html`.
- Keep assets local; no external dependencies or CDN links unless strictly necessary.

## Comment style

- Never place comments on the first two lines of a source file; start with imports or declarations.
- Prefer concise section headings such as `// ── Constants ──` or a three-line banner for major sections so files remain easy to scan.
- Use JSDoc blocks only when an API, intent, edge case, or constraint needs explanation; do not restate the code.

## Boundaries

- Do not add build tools or `package.json` unless explicitly requested.
- Do not introduce JavaScript frameworks; the project is vanilla HTML/CSS.
