// Utility functions
const Utils = {
  // Lucide icon names mapped to category keys
  iconMap: {
    // Income icons
    salary: 'wallet',
    business: 'briefcase-business',
    gift: 'gift',
    money: 'banknote',

    // Expense icons
    housing: 'house',
    food: 'utensils',
    transport: 'car',
    shopping: 'shopping-bag',
    health: 'heart-pulse',
    entertainment: 'film',
    education: 'graduation-cap',
    utilities: 'receipt',
    vehicle: 'car',
    travel: 'plane',
    personal: 'user',
    other: 'ellipsis',

    // Action icons
    edit: 'edit',
    delete: 'trash-2',
  },

  // Get Lucide icon HTML by name
  getIcon(name, size = 1.25) {
    const lucideName = this.iconMap[name] || this.iconMap.other;
    return `<i data-lucide="${lucideName}" class="nav-icon" style="width: ${size}rem; height: ${size}rem;"></i>`;
  },

  // Initialize Lucide icons (call after dynamic content insertion)
  initLucide() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  // Generate unique ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  },

  // Current currency setting
  currentCurrency: 'PHP',

  // Set and get currency
  setCurrency(currency) {
    if (currency) {
      this.currentCurrency = currency;
    }
    return this.currentCurrency;
  },

  // Format currency
  formatCurrency(amount, currency = this.currentCurrency || 'PHP') {
    const symbols = {
      PHP: '₱',
      USD: '$',
      EUR: '€',
      GBP: '£'
    };
    const symbol = symbols[currency] || '₱';
    return `${symbol}${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  },

  // Maximum allowed amount: ₱999,999,999.99
  MAX_AMOUNT: 999999999.99,

  // Validate amount is within acceptable range
  validateAmount(amount, currency = this.currentCurrency || 'PHP') {
    if (typeof amount !== 'number' || isNaN(amount)) {
      return {
        valid: false,
        message: 'Please enter a valid number'
      };
    }
    if (amount < 0) {
      return {
        valid: false,
        message: 'Amount cannot be negative'
      };
    }
    if (amount > this.MAX_AMOUNT) {
      const symbols = {
        PHP: '₱',
        USD: '$',
        EUR: '€',
        GBP: '£'
      };
      const symbol = symbols[currency] || '₱';
      return {
        valid: false,
        message: `Amount cannot exceed ${symbol}${this.MAX_AMOUNT.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      };
    }
    return { valid: true };
  },

  // Format currency with compact notation (K/M/B/T suffixes)
  // ₱500 → ₱500, ₱1,000 → ₱1K, ₱80,000 → ₱80K, ₱1,500,000 → ₱1.5M, ₱1,000,000,000 → ₱1B
  formatCurrencyCompact(amount, currency = this.currentCurrency || 'PHP') {
    const symbols = {
      PHP: '₱',
      USD: '$',
      EUR: '€',
      GBP: '£'
    };
    const symbol = symbols[currency] || '₱';

    // Handle negative amounts
    const sign = amount < 0 ? '-' : '';
    const absAmount = Math.abs(amount);

    // Below 1,000: show the plain number
    if (absAmount < 1000) {
      return `${sign}${symbol}${absAmount.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
    }

    // Each suffix covers its own range: K = thousands, M = millions, B = billions, T = trillions
    const suffixes = ['K', 'M', 'B', 'T'];
    for (let i = 0; i < suffixes.length; i++) {
      const divisor = Math.pow(1000, i + 1);
      if (absAmount < divisor * 1000) {
        const value = absAmount / divisor;
        // Skip to the next suffix when rounding would reach 1,000 (e.g. 999,999 → ₱1M, not ₱1000.0K)
        if (Math.round(value * 10) / 10 >= 1000) continue;
        const formattedValue = value.toFixed(1).replace(/\.0$/, '');
        return `${sign}${symbol}${formattedValue}${suffixes[i]}`;
      }
    }

    // Beyond trillions: show the full number so the value is never misleading
    return `${sign}${symbol}${absAmount.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
  },

  // Format date
  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  // Get current date in YYYY-MM-DD format
  getToday() {
    return new Date().toISOString().split('T')[0];
  },

  // Get date N days ago
  getDaysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0];
  },

  // Get start of current month
  getMonthStart() {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
  },

  // Get end of current month
  getMonthEnd() {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().split('T')[0];
  },

  // Get start of current week (Monday)
  getWeekStart() {
    const date = new Date();
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
    return new Date(date.setDate(diff)).toISOString().split('T')[0];
  },

  // Get end of current week (Sunday)
  getWeekEnd() {
    const date = new Date();
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? 0 : 7);
    return new Date(date.setDate(diff)).toISOString().split('T')[0];
  },

  // Get start of current quarter
  getQuarterStart() {
    const date = new Date();
    const month = date.getMonth();
    const quarterStartMonth = Math.floor(month / 3) * 3;
    return new Date(date.getFullYear(), quarterStartMonth, 1).toISOString().split('T')[0];
  },

  // Get end of current quarter
  getQuarterEnd() {
    const date = new Date();
    const month = date.getMonth();
    const quarterEndMonth = Math.floor(month / 3) * 3 + 3;
    return new Date(date.getFullYear(), quarterEndMonth, 0).toISOString().split('T')[0];
  },

  // Get start of current year
  getYearStart() {
    const date = new Date();
    return new Date(date.getFullYear(), 0, 1).toISOString().split('T')[0];
  },

  // Get end of current year
  getYearEnd() {
    const date = new Date();
    return new Date(date.getFullYear(), 11, 31).toISOString().split('T')[0];
  },

  // Validate a date string is valid YYYY-MM-DD format
  validateDate(dateString) {
    // Check if it's a string and matches YYYY-MM-DD format
    if (typeof dateString !== 'string') {
      return {
        valid: false,
        message: 'Date must be a valid date string'
      };
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(dateString)) {
      return {
        valid: false,
        message: 'Date must be in YYYY-MM-DD format'
      };
    }

    // Parse the date components
    const parts = dateString.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // Check for valid month
    if (month < 1 || month > 12) {
      return {
        valid: false,
        message: 'Month must be between 01 and 12'
      };
    }

    // Check for valid day
    if (day < 1 || day > 31) {
      return {
        valid: false,
        message: 'Day must be between 01 and 31'
      };
    }

    // Check for days in month (accounting for leap years)
    const daysInMonth = new Date(year, month, 0).getDate();
    if (day > daysInMonth) {
      return {
        valid: false,
        message: `Day must be between 01 and ${daysInMonth} for the selected month`
      };
    }

    // Check if it's a valid date object (catches invalid dates like Feb 30)
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return {
        valid: false,
        message: 'Invalid date'
      };
    }

    return { valid: true };
  },

  // Validate a transaction record before saving
  validateTransaction(transaction) {
    if (!transaction || typeof transaction !== 'object' || Array.isArray(transaction)) {
      return { valid: false, errors: ['Transaction must be an object'] };
    }

    const errors = [];

    if (typeof transaction.id !== 'string' || transaction.id.trim() === '') {
      errors.push('Transaction ID is required');
    }
    if (transaction.type !== 'income' && transaction.type !== 'expense') {
      errors.push('Transaction type must be "income" or "expense"');
    }
    if (typeof transaction.categoryId !== 'string' || transaction.categoryId.trim() === '') {
      errors.push('Transaction category is required');
    }
    if (transaction.description !== undefined && typeof transaction.description !== 'string') {
      errors.push('Transaction description must be a string');
    }
    if (typeof transaction.amount !== 'number' || !isFinite(transaction.amount) || transaction.amount < 0 || transaction.amount > this.MAX_AMOUNT) {
      errors.push('Transaction amount must be a valid number');
    }
    if (!this.validateDate(transaction.date).valid) {
      errors.push('Transaction date must be a valid date (YYYY-MM-DD)');
    }

    return { valid: errors.length === 0, errors };
  },

  // Validate a budget record before saving
  validateBudget(budget) {
    if (!budget || typeof budget !== 'object' || Array.isArray(budget)) {
      return { valid: false, errors: ['Budget must be an object'] };
    }

    const errors = [];

    if (typeof budget.id !== 'string' || budget.id.trim() === '') {
      errors.push('Budget ID is required');
    }
    if (typeof budget.categoryId !== 'string' || budget.categoryId.trim() === '') {
      errors.push('Budget category is required');
    }
    if (typeof budget.amount !== 'number' || !isFinite(budget.amount) || budget.amount < 0 || budget.amount > this.MAX_AMOUNT) {
      errors.push('Budget amount must be a valid number');
    }
    if (!['weekly', 'monthly', 'yearly'].includes(budget.period)) {
      errors.push('Budget period must be "weekly", "monthly", or "yearly"');
    }
    if (budget.name !== undefined && typeof budget.name !== 'string') {
      errors.push('Budget name must be a string');
    }

    return { valid: errors.length === 0, errors };
  },

  // Validate a category record before saving
  validateCategory(category) {
    if (!category || typeof category !== 'object' || Array.isArray(category)) {
      return { valid: false, errors: ['Category must be an object'] };
    }

    const errors = [];

    if (typeof category.id !== 'string' || category.id.trim() === '') {
      errors.push('Category ID is required');
    }
    if (typeof category.name !== 'string' || category.name.trim() === '') {
      errors.push('Category name is required');
    }
    if (category.type !== 'income' && category.type !== 'expense') {
      errors.push('Category type must be "income" or "expense"');
    }
    if (category.icon !== undefined && typeof category.icon !== 'string') {
      errors.push('Category icon must be a string');
    }
    if (category.color !== undefined && typeof category.color !== 'string') {
      errors.push('Category color must be a string');
    }

    return { valid: errors.length === 0, errors };
  },

  // Validate a recurring transaction record before saving
  validateRecurringTransaction(recurringTransaction) {
    if (!recurringTransaction || typeof recurringTransaction !== 'object' || Array.isArray(recurringTransaction)) {
      return { valid: false, errors: ['Recurring transaction must be an object'] };
    }

    const errors = [];

    if (typeof recurringTransaction.id !== 'string' || recurringTransaction.id.trim() === '') {
      errors.push('Recurring transaction ID is required');
    }
    if (recurringTransaction.type !== 'income' && recurringTransaction.type !== 'expense') {
      errors.push('Recurring transaction type must be "income" or "expense"');
    }
    if (typeof recurringTransaction.categoryId !== 'string' || recurringTransaction.categoryId.trim() === '') {
      errors.push('Recurring transaction category is required');
    }
    if (recurringTransaction.description !== undefined && typeof recurringTransaction.description !== 'string') {
      errors.push('Recurring transaction description must be a string');
    }
    if (typeof recurringTransaction.amount !== 'number' || !isFinite(recurringTransaction.amount) || recurringTransaction.amount < 0 || recurringTransaction.amount > this.MAX_AMOUNT) {
      errors.push('Recurring transaction amount must be a valid number');
    }
    if (!['weekly', 'monthly', 'yearly'].includes(recurringTransaction.frequency)) {
      errors.push('Recurring transaction frequency must be "weekly", "monthly", or "yearly"');
    }
    if (!this.validateDate(recurringTransaction.startDate).valid) {
      errors.push('Recurring transaction start date must be a valid date (YYYY-MM-DD)');
    }
    if (recurringTransaction.endDate !== null && recurringTransaction.endDate !== undefined && !this.validateDate(recurringTransaction.endDate).valid) {
      errors.push('Recurring transaction end date must be a valid date (YYYY-MM-DD)');
    }

    return { valid: errors.length === 0, errors };
  },

  // Filter transactions by date range
  filterByDateRange(transactions, startDate, endDate) {
    return transactions.filter(t => t.date >= startDate && t.date <= endDate);
  },

  // Filter transactions by type
  filterByType(transactions, type) {
    if (type === 'all') return transactions;
    return transactions.filter(t => t.type === type);
  },

  // Filter transactions by category
  filterByCategory(transactions, categoryId) {
    if (categoryId === 'all') return transactions;
    return transactions.filter(t => t.categoryId === categoryId);
  },

  // Calculate totals
  calculateTotals(transactions) {
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    return {
      income,
      expenses,
      balance: income - expenses,
      savingsRate: income > 0 ? ((income - expenses) / income * 100) : 0
    };
  },

  // Group transactions by category
  groupByCategory(transactions, categories) {
    const categoryMap = {};
    categories.forEach(c => {
      categoryMap[c.id] = { ...c, total: 0, count: 0 };
    });

    transactions.forEach(t => {
      if (categoryMap[t.categoryId]) {
        categoryMap[t.categoryId].total += t.amount;
        categoryMap[t.categoryId].count += 1;
      }
    });

    return Object.values(categoryMap).filter(c => c.total > 0);
  },

  // Get category by ID
  getCategoryById(categories, id) {
    for (const type of ['income', 'expense']) {
      const found = categories[type]?.find(c => c.id === id);
      if (found) return found;
    }
    return null;
  },

  // Debounce function
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Show notification
  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    // Position notification above bottom navbar, avoiding FAB overlap
    const navbar = document.querySelector('.bottom-nav');
    const navbarHeight = navbar ? navbar.offsetHeight : 0;
    const safeAreaBottom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-bottom)').trim()) || 0;
    const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const bottomOffsetPx = navbarHeight + safeAreaBottom + rootFontSize; // 1rem gap above navbar in pixels
    const bottomOffsetRem = bottomOffsetPx / rootFontSize; // Convert to rem

    notification.style.cssText = `
      position: fixed;
      bottom: ${bottomOffsetRem}rem;
      right: 1.5rem;
      max-width: calc(100vw - 3rem);
      padding: 1rem 1.5rem;
      border-radius: 0.5rem;
      color: white;
      font-weight: 500;
      z-index: 2000;
      animation: slideIn 0.3s ease;
      background-color: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--accent)'};
      box-shadow: var(--shadow-lg);
      word-wrap: break-word;
      overflow-wrap: break-word;
    `;
    document.body.appendChild(notification);

    // Notify FAB system after slideIn ends: getBoundingClientRect() includes
    // the translateX(100%) transform, so firing earlier would measure the
    // notification off-screen and the FAB would never adjust
    notification.addEventListener('animationend', () => {
      document.dispatchEvent(new CustomEvent('lago-notification-show', { detail: { element: notification }, bubbles: true }));
    }, { once: true });

    // Handle long notifications with internal scrolling
    if (notification.scrollHeight > window.innerHeight * 0.3) {
      notification.style.maxHeight = '30vh';
      notification.style.overflowY = 'auto';
      notification.style.overscrollBehavior = 'contain';
    }

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      document.dispatchEvent(new CustomEvent('lago-notification-hide', { detail: { element: notification }, bubbles: true }));
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  },

  // Escape HTML
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  // Convert string to title case
  toTitleCase(str) {
    if (!str) return '';
    return str
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  },

  // Escape CSV field - wraps in quotes if contains comma, quote, or newline
  escapeCsvField(value) {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  },

  // Button loading state: same width, label swaps for spinner, second click ignored
  setLoading(btn, isLoading) {
    if (!btn) return;
    if (isLoading) {
      if (btn.dataset.loading === 'true') return; // ignore second click
      btn.dataset.loading = 'true';
      btn.dataset.originalHtml = btn.innerHTML;
      btn.style.width = `${btn.offsetWidth}px`; // lock width, no layout shift
      btn.textContent = '';
      btn.classList.add('btn-loading');
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      const spinner = document.createElement('span');
      spinner.className = 'btn-spinner';
      spinner.setAttribute('aria-hidden', 'true');
      spinner.innerHTML = '<i data-lucide="loader-circle"></i>';
      btn.appendChild(spinner);
      this.initLucide();
    } else {
      if (btn.dataset.loading !== 'true') return;
      btn.innerHTML = btn.dataset.originalHtml;
      delete btn.dataset.originalHtml;
      btn.dataset.loading = 'false';
      btn.classList.remove('btn-loading');
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.style.width = '';
      this.initLucide();
    }
  },

  // Button disabled state with a reason the user can see (tooltip)
  setDisabled(btn, isDisabled, reason) {
    if (!btn) return;
    btn.disabled = isDisabled;
    if (isDisabled) {
      btn.title = reason || 'This button is disabled';
    } else {
      btn.removeAttribute('title');
    }
  },

  // Validate settings object
  // Valid themes: 'dark', 'light', 'system'
  // Valid currencies: 'PHP', 'USD', 'EUR', 'GBP'
  validateSettings(settings) {
    const errors = [];

    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      return {
        valid: false,
        errors: ['Settings must be an object']
      };
    }

    if (settings.theme !== undefined && !['dark', 'light', 'system'].includes(settings.theme)) {
      errors.push('Theme must be "dark", "light", or "system"');
    }

    if (settings.currency !== undefined && !['PHP', 'USD', 'EUR', 'GBP'].includes(settings.currency)) {
      errors.push('Currency must be "PHP", "USD", "EUR", or "GBP"');
    }

    return {
      valid: errors.length === 0,
      errors: errors
    };
  }
};

// Add notification animations to document
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);