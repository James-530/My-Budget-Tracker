// Storage utility for LocalStorage operations
const Storage = {
  // Keys
  KEYS: {
    TRANSACTIONS: 'lago_transactions',
    BUDGETS: 'lago_budgets',
    CATEGORIES: 'lago_categories',
    SETTINGS: 'lago_settings'
  },

  // Default data
  DEFAULTS: {
    TRANSACTIONS: [],
    BUDGETS: [],
    CATEGORIES: {
      income: [
        { id: 'income_salary', name: 'Salary', icon: 'salary', color: '#22C55E', type: 'income' },
        { id: 'income_business', name: 'Business', icon: 'business', color: '#3B82F6', type: 'income' },
        { id: 'income_gift', name: 'Gift', icon: 'gift', color: '#A855F7', type: 'income' },
        { id: 'income_other', name: 'Other', icon: 'other', color: '#FBBF24', type: 'income' }
      ],
      expense: [
        { id: 'expense_housing', name: 'Housing', icon: 'housing', color: '#EF4444', type: 'expense' },
        { id: 'expense_food', name: 'Food', icon: 'food', color: '#F97316', type: 'expense' },
        { id: 'expense_transport', name: 'Transport', icon: 'transport', color: '#06B6D4', type: 'expense' },
        { id: 'expense_shopping', name: 'Shopping', icon: 'shopping', color: '#EC4899', type: 'expense' },
        { id: 'expense_health', name: 'Health', icon: 'health', color: '#22C55E', type: 'expense' },
        { id: 'expense_entertainment', name: 'Entertainment', icon: 'entertainment', color: '#A855F7', type: 'expense' },
        { id: 'expense_education', name: 'Education', icon: 'education', color: '#3B82F6', type: 'expense' },
        { id: 'expense_utilities', name: 'Utilities', icon: 'utilities', color: '#FBBF24', type: 'expense' },
        { id: 'expense_vehicle', name: 'Vehicle', icon: 'vehicle', color: '#64748B', type: 'expense' },
        { id: 'expense_travel', name: 'Travel', icon: 'travel', color: '#14B8A6', type: 'expense' },
        { id: 'expense_personal', name: 'Personal', icon: 'personal', color: '#F472B6', type: 'expense' },
        { id: 'expense_other', name: 'Other', icon: 'other', color: '#9CA3AF', type: 'expense' }
      ]
    },
    SETTINGS: {
      theme: 'dark',
      currency: 'PHP'
    }
  },

  // Initialize default data if not exists
  init() {
    Object.entries(this.KEYS).forEach(([key, storageKey]) => {
      if (!localStorage.getItem(storageKey)) {
        const defaultData = this.DEFAULTS[key];
        if (defaultData !== undefined) {
          localStorage.setItem(storageKey, JSON.stringify(defaultData));
        }
      }
    });
  },

  // Generic get/set
  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Storage get error:', e);
      return null;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage set error:', e);
      return false;
    }
  },

  // Transactions
  getTransactions() {
    return this.get(this.KEYS.TRANSACTIONS) || [];
  },

  saveTransactions(transactions) {
    return this.set(this.KEYS.TRANSACTIONS, transactions);
  },

  addTransaction(transaction) {
    const transactions = this.getTransactions();
    transactions.unshift(transaction);
    return this.saveTransactions(transactions);
  },

  updateTransaction(id, updates) {
    const transactions = this.getTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
      transactions[index] = { ...transactions[index], ...updates };
      return this.saveTransactions(transactions);
    }
    return false;
  },

  deleteTransaction(id) {
    const transactions = this.getTransactions().filter(t => t.id !== id);
    return this.saveTransactions(transactions);
  },

  // Budgets
  getBudgets() {
    return this.get(this.KEYS.BUDGETS) || [];
  },

  saveBudgets(budgets) {
    return this.set(this.KEYS.BUDGETS, budgets);
  },

  addBudget(budget) {
    const budgets = this.getBudgets();
    budgets.push(budget);
    return this.saveBudgets(budgets);
  },

  updateBudget(id, updates) {
    const budgets = this.getBudgets();
    const index = budgets.findIndex(b => b.id === id);
    if (index !== -1) {
      budgets[index] = { ...budgets[index], ...updates };
      return this.saveBudgets(budgets);
    }
    return false;
  },

  deleteBudget(id) {
    const budgets = this.getBudgets().filter(b => b.id !== id);
    return this.saveBudgets(budgets);
  },

  // Categories
  getCategories() {
    return this.get(this.KEYS.CATEGORIES) || this.DEFAULTS.CATEGORIES;
  },

  saveCategories(categories) {
    return this.set(this.KEYS.CATEGORIES, categories);
  },

  getCategoriesByType(type) {
    const categories = this.getCategories();
    return categories[type] || [];
  },

  addCategory(category) {
    const categories = this.getCategories();
    if (!categories[category.type]) {
      categories[category.type] = [];
    }
    categories[category.type].push(category);
    return this.saveCategories(categories);
  },

  updateCategory(type, id, updates) {
    const categories = this.getCategories();
    const index = categories[type]?.findIndex(c => c.id === id);
    if (index !== -1 && index !== undefined) {
      categories[type][index] = { ...categories[type][index], ...updates };
      return this.saveCategories(categories);
    }
    return false;
  },

  deleteCategory(type, id) {
    const categories = this.getCategories();
    if (categories[type]) {
      categories[type] = categories[type].filter(c => c.id !== id);
      return this.saveCategories(categories);
    }
    return false;
  },

  // Settings
  getSettings() {
    return this.get(this.KEYS.SETTINGS) || this.DEFAULTS.SETTINGS;
  },

  saveSettings(settings) {
    return this.set(this.KEYS.SETTINGS, settings);
  },

  // Export/Import
  exportData() {
    return {
      transactions: this.getTransactions(),
      budgets: this.getBudgets(),
      categories: this.getCategories(),
      settings: this.getSettings()
    };
  },

  // Validate imported backup data before it is saved
  validateImportData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;

    // A backup must contain at least one data section
    const hasSection = ['transactions', 'budgets', 'categories', 'settings']
      .some(section => data[section] !== undefined);
    if (!hasSection) return false;

    // Transactions: array of valid transaction objects
    if (data.transactions !== undefined) {
      if (!Array.isArray(data.transactions)) return false;
      const isValid = data.transactions.every(t =>
        t && typeof t === 'object' &&
        typeof t.id === 'string' && t.id.trim() !== '' &&
        (t.type === 'income' || t.type === 'expense') &&
        typeof t.categoryId === 'string' &&
        typeof t.amount === 'number' && isFinite(t.amount) && t.amount >= 0 &&
        typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
        (t.description === undefined || typeof t.description === 'string')
      );
      if (!isValid) return false;
    }

    // Budgets: array of valid budget objects
    if (data.budgets !== undefined) {
      if (!Array.isArray(data.budgets)) return false;
      const isValid = data.budgets.every(b =>
        b && typeof b === 'object' &&
        typeof b.id === 'string' && b.id.trim() !== '' &&
        typeof b.categoryId === 'string' &&
        typeof b.amount === 'number' && isFinite(b.amount) && b.amount >= 0 &&
        ['weekly', 'monthly', 'yearly'].includes(b.period)
      );
      if (!isValid) return false;
    }

    // Categories: object with income/expense arrays of valid category objects
    if (data.categories !== undefined) {
      if (!data.categories || typeof data.categories !== 'object' || Array.isArray(data.categories)) return false;
      const isValidCategory = c =>
        c && typeof c === 'object' &&
        typeof c.id === 'string' && c.id.trim() !== '' &&
        typeof c.name === 'string' && c.name.trim() !== '' &&
        (c.type === 'income' || c.type === 'expense');
      const isValidGroup = group => group === undefined ||
        (Array.isArray(group) && group.every(isValidCategory));
      if (!isValidGroup(data.categories.income) || !isValidGroup(data.categories.expense)) return false;
    }

    // Settings: valid theme and currency values
    if (data.settings !== undefined) {
      if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) return false;
      const themeOk = data.settings.theme === undefined ||
        ['dark', 'light', 'system'].includes(data.settings.theme);
      const currencyOk = data.settings.currency === undefined ||
        ['PHP', 'USD', 'EUR', 'GBP'].includes(data.settings.currency);
      if (!themeOk || !currencyOk) return false;
    }

    return true;
  },

  // Replace current data with validated backup data (all-or-nothing)
  importData(data) {
    if (!this.validateImportData(data)) {
      return false;
    }

    // Remember current data so a failed write can be rolled back
    const previous = {
      transactions: data.transactions !== undefined ? this.getTransactions() : null,
      budgets: data.budgets !== undefined ? this.getBudgets() : null,
      categories: data.categories !== undefined ? this.getCategories() : null,
      settings: data.settings !== undefined ? this.getSettings() : null
    };

    let success = true;
    if (data.transactions !== undefined) success = this.saveTransactions(data.transactions) && success;
    if (data.budgets !== undefined) success = this.saveBudgets(data.budgets) && success;
    if (data.categories !== undefined) success = this.saveCategories(data.categories) && success;
    if (data.settings !== undefined) success = this.saveSettings(data.settings) && success;

    // Never leave existing data half-replaced
    if (!success) {
      if (previous.transactions) this.saveTransactions(previous.transactions);
      if (previous.budgets) this.saveBudgets(previous.budgets);
      if (previous.categories) this.saveCategories(previous.categories);
      if (previous.settings) this.saveSettings(previous.settings);
    }

    return success;
  },

  clearAllData() {
    Object.values(this.KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
    this.init();
  }
};

// Initialize on load
Storage.init();