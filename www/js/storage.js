// Storage utility for LocalStorage operations
const Storage = {
  // Validate date is correct YYYY-MM-DD format with actual calendar validation
  _validateDate(dateString) {
    if (typeof dateString !== 'string') return false;

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(dateString)) return false;

    const parts = dateString.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // Check valid month
    if (month < 1 || month > 12) return false;

    // Check valid day (accounting for days in month and leap years)
    const daysInMonth = new Date(year, month, 0).getDate();
    if (day < 1 || day > daysInMonth) return false;

    return true;
  },

  // Generate a unique ID that doesn't collide with existing records
  generateUniqueId(type) {
    const existingIds = {
      transaction: this.getTransactions().map(t => t.id),
      budget: this.getBudgets().map(b => b.id),
      category: [...(this.getCategories().income || []), ...(this.getCategories().expense || [])].map(c => c.id)
    };

    let attempts = 0;
    const maxAttempts = 100;
    do {
      const id = Utils.generateId();
      if (!existingIds[type]?.includes(id)) {
        return id;
      }
      attempts++;
    } while (attempts < maxAttempts);

    // Fallback: add timestamp suffix if we couldn't find a unique ID
    return Utils.generateId() + '_' + Date.now().toString(36);
  },

  // Keys
  KEYS: {
    TRANSACTIONS: 'lago_transactions',
    BUDGETS: 'lago_budgets',
    CATEGORIES: 'lago_categories',
    SETTINGS: 'lago_settings',
    BACKUP: 'lago_backup',
    RECURRING_TRANSACTIONS: 'lago_recurring_transactions'
  },

  // Default data
  DEFAULTS: {
    TRANSACTIONS: [],
    BUDGETS: [],
    RECURRING_TRANSACTIONS: [],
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
    const data = this.get(this.KEYS.TRANSACTIONS);
    if (!Array.isArray(data)) {
      return [];
    }
    // Filter out corrupted records (non-objects, missing required fields)
    return data.filter(t => {
      if (!t || typeof t !== 'object') {
        console.warn('Storage: Skipping corrupted transaction record');
        return false;
      }
      if (typeof t.id !== 'string' || typeof t.amount !== 'number' || typeof t.type !== 'string' || typeof t.date !== 'string') {
        console.warn('Storage: Skipping transaction with missing required fields');
        return false;
      }
      return true;
    });
  },

  saveTransactions(transactions) {
    // Validate all transactions before saving
    const invalidTransactions = transactions.filter(t => {
      const result = Utils.validateTransaction(t);
      return !result.valid;
    });

    if (invalidTransactions.length > 0) {
      console.error('Storage: Cannot save transactions - invalid records found:', invalidTransactions.length);
      return false;
    }

    return this.set(this.KEYS.TRANSACTIONS, transactions);
  },

  // Budgets
  getBudgets() {
    const data = this.get(this.KEYS.BUDGETS);
    if (!Array.isArray(data)) {
      return [];
    }
    // Filter out corrupted records
    return data.filter(b => {
      if (!b || typeof b !== 'object') {
        console.warn('Storage: Skipping corrupted budget record');
        return false;
      }
      if (typeof b.id !== 'string' || typeof b.amount !== 'number' || typeof b.categoryId !== 'string' || typeof b.period !== 'string') {
        console.warn('Storage: Skipping budget with missing required fields');
        return false;
      }
      return true;
    });
  },

  addTransaction(transaction) {
    // Validate transaction before adding
    const validation = Utils.validateTransaction(transaction);
    if (!validation.valid) {
      console.error('Storage: Cannot add transaction - validation failed:', validation.errors);
      return false;
    }

    const transactions = this.getTransactions();
    // Prevent duplicate IDs
    if (transactions.some(t => t.id === transaction.id)) {
      console.error('Storage: Cannot add transaction - duplicate ID');
      return false;
    }
    transactions.unshift(transaction);
    return this.saveTransactions(transactions);
  },

  updateTransaction(id, updates) {
    const transactions = this.getTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
      const mergedTransaction = { ...transactions[index], ...updates };
      // Validate merged transaction
      const validation = Utils.validateTransaction(mergedTransaction);
      if (!validation.valid) {
        console.error('Storage: Cannot update transaction - validation failed:', validation.errors);
        return false;
      }
      transactions[index] = mergedTransaction;
      return this.saveTransactions(transactions);
    }
    return false;
  },

  deleteTransaction(id) {
    const transactions = this.getTransactions().filter(t => t.id !== id);
    return this.saveTransactions(transactions);
  },

  saveBudgets(budgets) {
    // Validate all budgets before saving
    const invalidBudgets = budgets.filter(b => {
      const result = Utils.validateBudget(b);
      return !result.valid;
    });

    if (invalidBudgets.length > 0) {
      console.error('Storage: Cannot save budgets - invalid records found:', invalidBudgets.length);
      return false;
    }

    return this.set(this.KEYS.BUDGETS, budgets);
  },

  // Categories with sanitization
  getCategories() {
    const data = this.get(this.KEYS.CATEGORIES);

    // Check if data exists and has expected structure
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      console.warn('Storage: Categories data missing or invalid, using defaults');
      return this.DEFAULTS.CATEGORIES;
    }

    // Ensure both income and expense arrays exist
    if (!Array.isArray(data.income) || !Array.isArray(data.expense)) {
      console.warn('Storage: Categories missing income/expense arrays, using defaults');
      return this.DEFAULTS.CATEGORIES;
    }

    // Sanitize individual categories
    const sanitizedIncome = data.income.filter(c => {
      if (!c || typeof c !== 'object') {
        console.warn('Storage: Skipping corrupted income category');
        return false;
      }
      if (typeof c.id !== 'string' || typeof c.name !== 'string') {
        console.warn('Storage: Skipping income category with missing ID or name');
        return false;
      }
      return true;
    });

    const sanitizedExpense = data.expense.filter(c => {
      if (!c || typeof c !== 'object') {
        console.warn('Storage: Skipping corrupted expense category');
        return false;
      }
      if (typeof c.id !== 'string' || typeof c.name !== 'string') {
        console.warn('Storage: Skipping expense category with missing ID or name');
        return false;
      }
      return true;
    });

    // If both arrays are empty after sanitization, use defaults
    if (sanitizedIncome.length === 0 && sanitizedExpense.length === 0) {
      console.warn('Storage: No valid categories found, using defaults');
      return this.DEFAULTS.CATEGORIES;
    }

    return { income: sanitizedIncome, expense: sanitizedExpense };
  },

  saveCategories(categories) {
    // Validate all categories before saving
    const invalidCategories = [];

    if (!categories || typeof categories !== 'object') {
      console.error('Storage: Cannot save categories - invalid structure');
      return false;
    }

    if (Array.isArray(categories.income)) {
      categories.income.forEach((c, i) => {
        const result = Utils.validateCategory(c);
        if (!result.valid) invalidCategories.push({ type: 'income', index: i, element: c });
      });
    }

    if (Array.isArray(categories.expense)) {
      categories.expense.forEach((c, i) => {
        const result = Utils.validateCategory(c);
        if (!result.valid) invalidCategories.push({ type: 'expense', index: i, element: c });
      });
    }

    if (invalidCategories.length > 0) {
      console.error('Storage: Cannot save categories - invalid records found:', invalidCategories.length);
      return false;
    }

    return this.set(this.KEYS.CATEGORIES, categories);
  },

  getCategoriesByType(type) {
    const categories = this.getCategories();
    return categories[type] || [];
  },

  addCategory(category) {
    // Validate category before adding
    const validation = Utils.validateCategory(category);
    if (!validation.valid) {
      console.error('Storage: Cannot add category - validation failed:', validation.errors);
      return false;
    }

    const categories = this.getCategories();
    if (!categories[category.type]) {
      categories[category.type] = [];
    }
    // Prevent duplicate IDs
    if (categories[category.type].some(c => c.id === category.id)) {
      console.error('Storage: Cannot add category - duplicate ID');
      return false;
    }
    categories[category.type].push(category);
    return this.saveCategories(categories);
  },

  updateCategory(type, id, updates) {
    const categories = this.getCategories();
    const index = categories[type]?.findIndex(c => c.id === id);
    if (index !== -1 && index !== undefined) {
      // Merge updates and validate
      const mergedCategory = { ...categories[type][index], ...updates };
      const validation = Utils.validateCategory(mergedCategory);
      if (!validation.valid) {
        console.error('Storage: Cannot update category - validation failed:', validation.errors);
        return false;
      }
      categories[type][index] = mergedCategory;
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

  // Settings with validation and sanitization
  getSettings() {
    const data = this.get(this.KEYS.SETTINGS);

    // Check if data exists and is an object
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      console.warn('Storage: Settings data missing or invalid, using defaults');
      return this.DEFAULTS.SETTINGS;
    }

    // Validate and sanitize settings
    const settings = { ...this.DEFAULTS.SETTINGS };

    if (data.theme && ['dark', 'light', 'system'].includes(data.theme)) {
      settings.theme = data.theme;
    }

    if (data.currency && ['PHP', 'USD', 'EUR', 'GBP'].includes(data.currency)) {
      settings.currency = data.currency;
    }

    return settings;
  },

  saveSettings(settings) {
    // Validate settings before saving
    const validation = Utils.validateSettings(settings);
    if (!validation.valid) {
      console.error('Storage: Cannot save settings - validation failed:', validation.errors);
      return false;
    }

    return this.set(this.KEYS.SETTINGS, settings);
  },

  // Budgets
  addBudget(budget) {
    // Validate budget before adding
    const validation = Utils.validateBudget(budget);
    if (!validation.valid) {
      console.error('Storage: Cannot add budget - validation failed:', validation.errors);
      return false;
    }

    const budgets = this.getBudgets();
    // Prevent duplicate IDs
    if (budgets.some(b => b.id === budget.id)) {
      console.error('Storage: Cannot add budget - duplicate ID');
      return false;
    }

    budgets.push(budget);
    return this.saveBudgets(budgets);
  },

  updateBudget(id, updates) {
    const budgets = this.getBudgets();
    const index = budgets.findIndex(b => b.id === id);
    if (index !== -1) {
      // Merge updates and validate
      const mergedBudget = { ...budgets[index], ...updates };
      const validation = Utils.validateBudget(mergedBudget);
      if (!validation.valid) {
        console.error('Storage: Cannot update budget - validation failed:', validation.errors);
        return false;
      }
      budgets[index] = mergedBudget;
      return this.saveBudgets(budgets);
    }
    return false;
  },

  deleteBudget(id) {
    const budgets = this.getBudgets().filter(b => b.id !== id);
    return this.saveBudgets(budgets);
  },

  // Recurring Transactions
  getRecurringTransactions() {
    const data = this.get(this.KEYS.RECURRING_TRANSACTIONS);
    if (!Array.isArray(data)) {
      return [];
    }
    return data.filter(rt => {
      if (!rt || typeof rt !== 'object') {
        console.warn('Storage: Skipping corrupted recurring transaction record');
        return false;
      }
      if (typeof rt.id !== 'string' || typeof rt.amount !== 'number' || typeof rt.type !== 'string' || typeof rt.frequency !== 'string' || typeof rt.startDate !== 'string') {
        console.warn('Storage: Skipping recurring transaction with missing required fields');
        return false;
      }
      return true;
    });
  },

  saveRecurringTransactions(recurringTransactions) {
    return this.set(this.KEYS.RECURRING_TRANSACTIONS, recurringTransactions);
  },

  addRecurringTransaction(recurringTransaction) {
    const recurringTransactions = this.getRecurringTransactions();
    if (recurringTransactions.some(rt => rt.id === recurringTransaction.id)) {
      console.error('Storage: Cannot add recurring transaction - duplicate ID');
      return false;
    }
    recurringTransactions.unshift(recurringTransaction);
    return this.saveRecurringTransactions(recurringTransactions);
  },

  updateRecurringTransaction(id, updates) {
    const recurringTransactions = this.getRecurringTransactions();
    const index = recurringTransactions.findIndex(rt => rt.id === id);
    if (index !== -1) {
      recurringTransactions[index] = { ...recurringTransactions[index], ...updates };
      return this.saveRecurringTransactions(recurringTransactions);
    }
    return false;
  },

  deleteRecurringTransaction(id) {
    const recurringTransactions = this.getRecurringTransactions().filter(rt => rt.id !== id);
    return this.saveRecurringTransactions(recurringTransactions);
  },

  // Calculate next occurrence date based on frequency
  _calculateNextOccurrence(rt, fromDate) {
    const date = new Date(fromDate);
    switch (rt.frequency) {
      case 'weekly':
        date.setDate(date.getDate() + 7);
        break;
      case 'monthly':
        date.setMonth(date.getMonth() + 1);
        break;
      case 'yearly':
        date.setFullYear(date.getFullYear() + 1);
        break;
    }
    return date.toISOString().split('T')[0];
  },

  // Generate due recurring transactions (idempotent)
  generateDueRecurringTransactions() {
    const recurringTransactions = this.getRecurringTransactions();
    const today = Utils.getToday();
    const generated = [];

    recurringTransactions.forEach(rt => {
      // Skip if past end date
      if (rt.endDate && rt.startDate > rt.endDate) return;

      // Determine the date to start checking from
      let checkDate = rt.lastGenerated ? this._calculateNextOccurrence(rt, rt.lastGenerated) : rt.startDate;
      const generatedForThis = [];

      // Generate all occurrences up to today (and before endDate if set)
      while (checkDate <= today && (!rt.endDate || checkDate <= rt.endDate)) {
        // Create transaction from template
        const transaction = {
          id: this.generateUniqueId('transaction'),
          type: rt.type,
          categoryId: rt.categoryId,
          description: rt.description,
          amount: rt.amount,
          date: checkDate
        };

        // Add the transaction
        this.addTransaction(transaction);
        generated.push(transaction);
        generatedForThis.push(transaction);

        // Move to next occurrence
        checkDate = this._calculateNextOccurrence(rt, checkDate);
      }

      // Update lastGenerated if any were generated for this template
      if (generatedForThis.length > 0) {
        const lastGen = generatedForThis[generatedForThis.length - 1].date;
        this.updateRecurringTransaction(rt.id, { lastGenerated: lastGen });
      }
    });

    return generated;
  },

  // Export/Import
  exportData() {
    return {
      transactions: this.getTransactions(),
      budgets: this.getBudgets(),
      categories: this.getCategories(),
      settings: this.getSettings(),
      recurringTransactions: this.getRecurringTransactions()
    };
  },

  // Create a backup of current data before import
  createBackup() {
    const data = this.exportData();
    return this.set(this.KEYS.BACKUP, data);
  },

  // Validate imported backup data before it is saved
  // Options: checkDuplicates - detect ID conflicts with current data, currentData - data to compare against
  validateImportData(data, options = {}) {
    const errors = [];
    const conflicts = [];
    const MAX_AMOUNT = 999999999.99;

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { valid: false, errors: ['Data must be a JSON object'] };
    }

    // A backup must contain at least one data section
    const hasSection = ['transactions', 'budgets', 'categories', 'settings']
      .some(section => data[section] !== undefined);
    if (!hasSection) {
      return { valid: false, errors: ['Backup file must contain transactions, budgets, categories, or settings'] };
    }

    // Get current data for duplicate detection
    const currentData = options.currentData || this.exportData();

    // Transactions validation
    if (data.transactions !== undefined) {
      if (!Array.isArray(data.transactions)) {
        errors.push('Transactions must be an array');
      } else {
        for (let i = 0; i < data.transactions.length; i++) {
          const t = data.transactions[i];
          if (!t || typeof t !== 'object') {
            errors.push(`Transaction ${i + 1}: Invalid object`);
            continue;
          }
          if (typeof t.id !== 'string' || t.id.trim() === '') {
            errors.push(`Transaction ${i + 1}: ID is required`);
          } else if (options.checkDuplicates && currentData.transactions?.some(ot => ot.id === t.id)) {
            conflicts.push({ type: 'transaction', id: t.id });
          }
          if (t.type !== 'income' && t.type !== 'expense') {
            errors.push(`Transaction ${i + 1}: Type must be "income" or "expense"`);
          }
          if (typeof t.categoryId !== 'string') {
            errors.push(`Transaction ${i + 1}: Category ID is required`);
          }
          if (typeof t.amount !== 'number' || !isFinite(t.amount) || t.amount < 0 || t.amount > MAX_AMOUNT) {
            errors.push(`Transaction ${i + 1}: Invalid amount`);
          }
          if (!this._validateDate(t.date)) {
            errors.push(`Transaction ${i + 1}: Invalid date format`);
          }
          if (t.description !== undefined && typeof t.description !== 'string') {
            errors.push(`Transaction ${i + 1}: Description must be a string`);
          }
        }
        if (errors.some(e => e.includes('Transaction'))) return { valid: false, errors };
        if (conflicts.length > 0) {
          const uniqueConflicts = [...new Set(conflicts.map(c => c.id))];
          conflicts.push({ type: 'transaction', count: uniqueConflicts.length });
        }
      }
    }

    // Budgets validation
    if (data.budgets !== undefined) {
      if (!Array.isArray(data.budgets)) {
        errors.push('Budgets must be an array');
      } else {
        for (let i = 0; i < data.budgets.length; i++) {
          const b = data.budgets[i];
          if (!b || typeof b !== 'object') {
            errors.push(`Budget ${i + 1}: Invalid object`);
            continue;
          }
          if (typeof b.id !== 'string' || b.id.trim() === '') {
            errors.push(`Budget ${i + 1}: ID is required`);
          } else if (options.checkDuplicates && currentData.budgets?.some(ob => ob.id === b.id)) {
            conflicts.push({ type: 'budget', id: b.id });
          }
          if (typeof b.categoryId !== 'string') {
            errors.push(`Budget ${i + 1}: Category ID is required`);
          }
          if (typeof b.amount !== 'number' || !isFinite(b.amount) || b.amount < 0 || b.amount > MAX_AMOUNT) {
            errors.push(`Budget ${i + 1}: Invalid amount`);
          }
          if (!['weekly', 'monthly', 'yearly'].includes(b.period)) {
            errors.push(`Budget ${i + 1}: Period must be "weekly", "monthly", or "yearly"`);
          }
        }
      }
    }

    // Categories validation
    if (data.categories !== undefined) {
      if (!data.categories || typeof data.categories !== 'object' || Array.isArray(data.categories)) {
        errors.push('Categories must be an object with income/expense arrays');
      } else {
        const validateCategory = (c, type, idx) => {
          if (!c || typeof c !== 'object') {
            errors.push(`Category ${idx + 1}: Invalid object`);
            return false;
          }
          if (typeof c.id !== 'string' || c.id.trim() === '') {
            errors.push(`Category ${idx + 1}: ID is required`);
            return false;
          }
          if (typeof c.name !== 'string' || c.name.trim() === '') {
            errors.push(`Category ${idx + 1}: Name is required`);
            return false;
          }
          if (c.type !== 'income' && c.type !== 'expense') {
            errors.push(`Category ${idx + 1}: Type must be "income" or "expense"`);
            return false;
          }
          return true;
        };

        if (data.categories.income !== undefined && !Array.isArray(data.categories.income)) {
          errors.push('Income categories must be an array');
        } else {
          (data.categories.income || []).forEach((c, i) => validateCategory(c, 'income', i));
        }

        if (data.categories.expense !== undefined && !Array.isArray(data.categories.expense)) {
          errors.push('Expense categories must be an array');
        } else {
          (data.categories.expense || []).forEach((c, i) => validateCategory(c, 'expense', i));
        }

        // Ensure optional fields (icon, color) for backward compatibility
        if (data.categories.income || data.categories.expense) {
          const ensureOptionalFields = (cats, type) => {
            return (cats || []).map(c => ({
              id: c.id,
              name: c.name,
              type: c.type || type,
              icon: c.icon || 'other',
              color: c.color || (type === 'income' ? '#22C55E' : '#EF4444')
            }));
          };
          if (data.categories.income) data.categories.income = ensureOptionalFields(data.categories.income, 'income');
          if (data.categories.expense) data.categories.expense = ensureOptionalFields(data.categories.expense, 'expense');
        }
      }
    }

    // Settings validation (backward compatibility - extra fields allowed)
    if (data.settings !== undefined) {
      if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
        errors.push('Settings must be an object');
      } else {
        // Validate known fields, ignore extra unknown fields for backward compatibility
        if (data.settings.theme !== undefined && !['dark', 'light', 'system'].includes(data.settings.theme)) {
          errors.push('Settings: Invalid theme value');
        }
        if (data.settings.currency !== undefined && !['PHP', 'USD', 'EUR', 'GBP'].includes(data.settings.currency)) {
          errors.push('Settings: Invalid currency value');
        }
      }
    }

    // Recurring Transactions validation
    if (data.recurringTransactions !== undefined) {
      if (!Array.isArray(data.recurringTransactions)) {
        errors.push('Recurring transactions must be an array');
      } else {
        for (let i = 0; i < data.recurringTransactions.length; i++) {
          const rt = data.recurringTransactions[i];
          if (!rt || typeof rt !== 'object') {
            errors.push(`Recurring transaction ${i + 1}: Invalid object`);
            continue;
          }
          if (typeof rt.id !== 'string' || rt.id.trim() === '') {
            errors.push(`Recurring transaction ${i + 1}: ID is required`);
          } else if (options.checkDuplicates && currentData.recurringTransactions?.some(ort => ort.id === rt.id)) {
            conflicts.push({ type: 'recurringTransaction', id: rt.id });
          }
          if (rt.type !== 'income' && rt.type !== 'expense') {
            errors.push(`Recurring transaction ${i + 1}: Type must be "income" or "expense"`);
          }
          if (typeof rt.categoryId !== 'string') {
            errors.push(`Recurring transaction ${i + 1}: Category ID is required`);
          }
          if (typeof rt.amount !== 'number' || !isFinite(rt.amount) || rt.amount < 0 || rt.amount > MAX_AMOUNT) {
            errors.push(`Recurring transaction ${i + 1}: Invalid amount`);
          }
          if (!['weekly', 'monthly', 'yearly'].includes(rt.frequency)) {
            errors.push(`Recurring transaction ${i + 1}: Frequency must be "weekly", "monthly", or "yearly"`);
          }
          if (!this._validateDate(rt.startDate)) {
            errors.push(`Recurring transaction ${i + 1}: Invalid start date format`);
          }
          if (rt.endDate !== null && rt.endDate !== undefined && !this._validateDate(rt.endDate)) {
            errors.push(`Recurring transaction ${i + 1}: Invalid end date format`);
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors,
      conflicts: conflicts.length > 0 ? conflicts : undefined
    };
  },

  // Replace current data with validated backup data (all-or-nothing)
  importData(data) {
    const validation = this.validateImportData(data);
    if (!validation.valid) {
      console.error('Storage: Import data validation failed:', validation.errors);
      return false;
    }

    // Remember current data so a failed write can be rolled back
    const previous = {
      transactions: data.transactions !== undefined ? this.getTransactions() : null,
      budgets: data.budgets !== undefined ? this.getBudgets() : null,
      categories: data.categories !== undefined ? this.getCategories() : null,
      settings: data.settings !== undefined ? this.getSettings() : null,
      recurringTransactions: data.recurringTransactions !== undefined ? this.getRecurringTransactions() : null
    };

    let success = true;
    if (data.transactions !== undefined) success = this.saveTransactions(data.transactions) && success;
    if (data.budgets !== undefined) success = this.saveBudgets(data.budgets) && success;
    if (data.categories !== undefined) success = this.saveCategories(data.categories) && success;
    if (data.settings !== undefined) success = this.saveSettings(data.settings) && success;
    if (data.recurringTransactions !== undefined) success = this.saveRecurringTransactions(data.recurringTransactions) && success;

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
  },

  // Restore data from backup
  restoreFromBackup() {
    const backupData = this.get(this.KEYS.BACKUP);
    if (!backupData) {
      console.error('Storage: No backup found to restore');
      return false;
    }

    return this.importData(backupData);
  }
};

// Initialize on load
Storage.init();