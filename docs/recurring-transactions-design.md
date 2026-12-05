# Recurring Transactions Design

## Intent
Add recurring transaction templates (weekly/monthly/yearly) with automatic and manual generation of due transactions.

## Data Structure

```js
// Recurring Transaction Template
{
  id: string,
  type: 'income' | 'expense',
  categoryId: string,
  description: string,
  amount: number,
  frequency: 'weekly' | 'monthly' | 'yearly',
  startDate: string, // YYYY-MM-DD
  endDate: string | null, // YYYY-MM-DD, optional
  lastGenerated: string | null, // YYYY-MM-DD, when last generated
  createdAt: string // ISO timestamp
}
```

## Generation Logic (Idempotent)
- On app load: check all recurring templates, generate any due transactions
- Manual "Generate Due" button: same logic
- Idempotency: track `lastGenerated` date, only generate if next occurrence > lastGenerated
- For each template: calculate next occurrence from startDate/lastGenerated, generate while next <= today and (endDate is null or next <= endDate)

## Storage Changes (storage.js)
- `KEYS.RECURRING_TRANSACTIONS = 'lago-recurring-transactions'`
- `DEFAULTS.recurringTransactions = []`
- `getRecurringTransactions()`, `setRecurringTransactions()`
- `addRecurringTransaction()`, `updateRecurringTransaction()`, `deleteRecurringTransaction()`
- `generateDueRecurringTransactions()` - returns array of generated transactions

## UI Changes (transactions.html)
- New tab: "Recurring" alongside existing mobile/desktop views
- Recurring list shows: frequency badge, next due date, template details
- Add/Edit modal for recurring templates (extends transaction form with frequency, startDate, endDate)
- "Generate Due" button in recurring tab header
- Notification when transactions generated

## Files to Modify
1. `js/storage.js` - storage methods
2. `js/transactions.js` - recurring logic, UI handlers
3. `pages/transactions.html` - recurring tab, modal, list
4. `css/transactions.css` - recurring tab styles
5. `js/app.js` - call generateDueRecurringTransactions on init