// Transactions page functionality
import { Skeleton } from './utils/skeleton.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check if we're on transactions page
  if (!document.getElementById('mobile-transactions-list')) return;

  const searchFilter = document.getElementById('search-filter');
  const typeFilter = document.getElementById('type-filter');
  const categoryFilter = document.getElementById('category-filter');
  const dateStart = document.getElementById('date-start');
  const dateEnd = document.getElementById('date-end');
  const clearFiltersBtn = document.getElementById('clear-filters');
  // Get the visible add button (FAB on mobile, header button on desktop)
  const addTransactionBtn = (() => {
    const buttons = document.querySelectorAll('#add-transaction-btn');
    for (const btn of buttons) {
      if (window.getComputedStyle(btn).display !== 'none') return btn;
    }
    return buttons[0];
  })();
  const modalOverlay = document.getElementById('transaction-modal-overlay');
  const modal = document.getElementById('transaction-modal');
  const modalClose = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('cancel-btn');
  const form = document.getElementById('transaction-form');
  const modalTitle = document.getElementById('modal-title');
  const transType = document.getElementById('trans-type');
  const transCategory = document.getElementById('trans-category');

  const detailsModalOverlay = document.getElementById('details-modal-overlay');
  const detailsModal = document.getElementById('details-modal');
  const detailsModalClose = document.getElementById('details-modal-close');
  const detailsCloseBtn = document.getElementById('details-close-btn');
  const detailsEditBtn = document.getElementById('details-edit-btn');
  const detailsDeleteBtn = document.getElementById('details-delete-btn');

  // Recurring transaction elements
  const recurringHeader = document.getElementById('recurring-header');
  const recurringList = document.getElementById('recurring-transactions-list');
  const mobileList = document.getElementById('mobile-transactions-list');

  // Tab elements
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const generateDueBtn = document.getElementById('generate-due-btn');
  const recurringModalOverlay = document.getElementById('recurring-modal-overlay');
  const recurringModal = document.getElementById('recurring-modal');
  const recurringModalClose = document.getElementById('recurring-modal-close');
  const recurringCancelBtn = document.getElementById('recurring-cancel-btn');
  const recurringForm = document.getElementById('recurring-form');
  const recurringModalTitle = document.getElementById('recurring-modal-title');
  const recurringType = document.getElementById('recurring-type');
  const recurringCategory = document.getElementById('recurring-category');
  const recurringDescription = document.getElementById('recurring-description');
  const recurringAmount = document.getElementById('recurring-amount');
  const recurringFrequency = document.getElementById('recurring-frequency');
  const recurringStartDate = document.getElementById('recurring-start-date');
  const recurringEndDate = document.getElementById('recurring-end-date');
  const recurringId = document.getElementById('recurring-id');

  // Recurring details modal elements
  const recurringDetailsModalOverlay = document.getElementById('recurring-details-modal-overlay');
  const recurringDetailsModal = document.getElementById('recurring-details-modal');
  const recurringDetailsModalClose = document.getElementById('recurring-details-modal-close');
  const recurringDetailsCloseBtn = document.getElementById('recurring-details-close-btn');
  const recurringDetailsEditBtn = document.getElementById('recurring-details-edit-btn');
  const recurringDetailsDeleteBtn = document.getElementById('recurring-details-delete-btn');

  let editingTransactionId = null;
  let editingRecurringId = null;
  let currentRecurringTransaction = null;

  // Tab switching
  function switchTab(tabName) {
    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    tabContents.forEach(content => {
      content.classList.toggle('active', content.id === `${tabName === 'transactions' ? 'mobile' : 'recurring'}-transactions-list`);
    });
    if (recurringHeader) recurringHeader.hidden = tabName !== 'recurring';
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function showDetails(id) {
    const transaction = Storage.getTransactions().find(t => t.id === id);
    if (!transaction) return;

    const categories = Storage.getCategories();
    const category = Utils.getCategoryById(categories, transaction.categoryId);
    const typeClass = transaction.type === 'income' ? 'income' : 'expense';
    const sign = transaction.type === 'income' ? '+' : '-';

    document.getElementById('detail-date').textContent = Utils.formatDate(transaction.date);
    document.getElementById('detail-category').textContent = category?.name || 'Unknown';
    document.getElementById('detail-description').textContent = transaction.description;
    document.getElementById('detail-type').innerHTML = `<span class="type-badge ${typeClass}">${transaction.type}</span>`;
    document.getElementById('detail-amount').textContent = `${sign}${Utils.formatCurrency(transaction.amount)}`;
    document.getElementById('detail-amount').className = `stat-value ${typeClass}`;

    detailsEditBtn.onclick = () => {
      closeDetailsModal();
      openModal(transaction.id);
    };

    detailsDeleteBtn.onclick = () => {
      closeDetailsModal();
      deleteTransaction(transaction.id);
    };

    detailsModalOverlay.classList.add('active');
    detailsModal.classList.add('active');
    Utils.initLucide();
  }

  function closeDetailsModal() {
    detailsModalOverlay.classList.remove('active');
    detailsModal.classList.remove('active');
  }

  function renderTransactions() {
    let transactions = Storage.getTransactions();
    const categories = Storage.getCategories();

    // Apply filters
    const search = searchFilter.value.trim().toLowerCase();
    const type = typeFilter.value;
    const categoryId = categoryFilter.value;
    const startDate = dateStart.value;
    const endDate = dateEnd.value;

    transactions = Utils.filterByType(transactions, type);
    transactions = Utils.filterByCategory(transactions, categoryId);
    if (startDate) {
      transactions = transactions.filter(t => t.date >= startDate);
    }
    if (endDate) {
      transactions = transactions.filter(t => t.date <= endDate);
    }
    if (search) {
      transactions = transactions.filter(t => t.description.toLowerCase().includes(search));
    }

    // Populate category filter
    populateCategoryFilter(categories, type);

    if (transactions.length === 0) {
      const mobileList = document.getElementById('mobile-transactions-list');
      if (mobileList) {
        mobileList.innerHTML = '<p class="empty-state">No transactions yet</p>';
      }
      return;
    }

    const mobileList = document.getElementById('mobile-transactions-list');
    if (mobileList) {
      mobileList.innerHTML = transactions.map(t => {
        const category = Utils.getCategoryById(categories, t.categoryId);
        const icon = category ? Utils.getIcon(category.icon, 1.25) : Utils.getIcon('other', 1.25);
        const typeClass = t.type === 'income' ? 'income' : 'expense';
        const sign = t.type === 'income' ? '+' : '-';

        return `
          <div class="transaction-item" data-id="${t.id}" style="cursor: pointer;">
            <div class="transaction-icon" style="color: ${category?.color || 'var(--secondary-text)'}">${icon}</div>
            <div class="transaction-details">
              <div class="transaction-description">${Utils.escapeHtml(t.description)}</div>
              <div class="transaction-meta">
                <span class="transaction-category">${category?.name || 'Unknown'}</span>
                <span class="transaction-date">${Utils.formatDate(t.date)}</span>
              </div>
            </div>
            <div class="transaction-amount ${typeClass}">${sign}${Utils.formatCurrency(t.amount)}</div>
          </div>
        `;
      }).join('');

      // Add click listener for transaction items to show details
      mobileList.querySelectorAll('.transaction-item').forEach(item => {
        item.addEventListener('click', (e) => {
          showDetails(item.dataset.id);
        });
      });
    }

    // Apply stagger animation to skeleton items
    Skeleton.stagger('#mobile-transactions-list-skeleton');

    // Initialize Lucide icons for dynamically added content
    Utils.initLucide();
  }

  function populateCategoryFilter(categories, type) {
    const currentValue = categoryFilter.value;
    categoryFilter.innerHTML = '<option value="all">All Categories</option>';

    const categoryList = type === 'all' ? [...categories.income, ...categories.expense] : categories[type] || [];
    categoryList.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = `${cat.name}`;
      categoryFilter.appendChild(option);
    });

    if (categoryList.some(c => c.id === currentValue)) {
      categoryFilter.value = currentValue;
    }
  }

  function openModal(transactionId = null) {
    editingTransactionId = transactionId;
    const categories = Storage.getCategories();
    const type = transactionId ? Storage.getTransactions().find(t => t.id === transactionId)?.type || 'expense' : 'expense';

    // Reset form
    form.reset();
    document.getElementById('transaction-id').value = '';
    transType.value = type;

    // Add input event for auto-capitalize on description
    const descriptionInput = document.getElementById('trans-description');
    descriptionInput.addEventListener('blur', function() {
      this.value = Utils.toTitleCase(this.value.trim());
    }, { once: true });

    // Populate categories based on type
    populateCategorySelect(categories, type);

    if (transactionId) {
      modalTitle.textContent = 'Edit Transaction';
      const transaction = Storage.getTransactions().find(t => t.id === transactionId);
      if (transaction) {
        document.getElementById('transaction-id').value = transaction.id;
        document.getElementById('trans-description').value = transaction.description;
        document.getElementById('trans-amount').value = transaction.amount;
        document.getElementById('trans-date').value = transaction.date;
        transCategory.value = transaction.categoryId;
      }
    } else {
      modalTitle.textContent = 'Add Transaction';
      document.getElementById('trans-date').value = Utils.getToday();
    }

    modalOverlay.classList.add('active');
    modal.classList.add('active');
  }

  function populateCategorySelect(categories, type) {
    transCategory.innerHTML = '';
    const categoryList = categories[type] || [];
    categoryList.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = `${cat.name}`;
      transCategory.appendChild(option);
    });
  }

  function closeModal() {
    modalOverlay.classList.remove('active');
    modal.classList.remove('active');
    editingTransactionId = null;
  }

  function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
      Storage.deleteTransaction(id);
      renderTransactions();
      notifyDataChanged();
      Utils.showNotification('Transaction deleted', 'error');
    }
  }

  function notifyDataChanged() {
    window.dispatchEvent(new CustomEvent('lago-data-changed'));
  }

  // ===========================================
  // Recurring Transaction Functions
  // ===========================================

  function renderRecurringTransactions() {
    const recurringTransactions = Storage.getRecurringTransactions();
    const categories = Storage.getCategories();

    if (recurringTransactions.length === 0) {
      recurringList.innerHTML = '<p class="empty-state">No recurring transactions yet. Add one to get started.</p>';
      return;
    }

    const today = Utils.getToday();

    recurringList.innerHTML = recurringTransactions.map(rt => {
      const category = Utils.getCategoryById(categories, rt.categoryId);
      const icon = category ? Utils.getIcon(category.icon, 1.5) : Utils.getIcon('other', 1.5);
      const typeClass = rt.type === 'income' ? 'income' : 'expense';
      const sign = rt.type === 'income' ? '+' : '-';

      // Calculate next due date
      const nextDue = calculateNextDue(rt);
      const nextDueFormatted = nextDue ? Utils.formatDate(nextDue) : '—';

      // Check if due soon (within 7 days) or overdue
      let dueClass = '';
      if (nextDue) {
        const daysDiff = Math.ceil((new Date(nextDue) - new Date(today)) / (1000 * 60 * 60 * 24));
        if (daysDiff < 0) dueClass = 'overdue';
        else if (daysDiff <= 7) dueClass = 'due-soon';
      }

      const frequencyLabel = rt.frequency.charAt(0).toUpperCase() + rt.frequency.slice(1);

      return `
        <div class="recurring-item" data-id="${rt.id}">
          <div class="recurring-item-icon ${typeClass}" style="color: ${category?.color || 'var(--secondary-text)'}">${icon}</div>
          <div class="recurring-item-details">
            <div class="recurring-item-main">
              <span class="recurring-item-description">${Utils.escapeHtml(rt.description)}</span>
              <span class="recurring-item-category">${category?.name || 'Unknown'}</span>
            </div>
            <div class="recurring-item-meta">
              <span class="recurring-frequency-badge frequency-badge ${rt.frequency}">${frequencyLabel}</span>
              <span class="recurring-next-due ${dueClass}">
                <i data-lucide="calendar" class="nav-icon" style="width: 0.875rem; height: 0.875rem;"></i>
                Next: ${nextDueFormatted}
              </span>
            </div>
          </div>
          <div class="recurring-item-amount ${typeClass}">${sign}${Utils.formatCurrency(rt.amount)}</div>
          <div class="recurring-item-actions">
            <button type="button" class="btn btn-secondary btn-sm recurring-edit-btn" data-id="${rt.id}" aria-label="Edit">
              <i data-lucide="edit" class="nav-icon" style="width: 1rem; height: 1rem;"></i>
            </button>
            <button type="button" class="btn btn-danger btn-sm recurring-delete-btn" data-id="${rt.id}" aria-label="Delete">
              <i data-lucide="trash-2" class="nav-icon" style="width: 1rem; height: 1rem;"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Add click listeners for recurring items
    recurringList.querySelectorAll('.recurring-item').forEach(item => {
      item.addEventListener('click', (e) => {
        // Don't trigger if clicking on action buttons
        if (e.target.closest('.recurring-edit-btn') || e.target.closest('.recurring-delete-btn')) return;
        showRecurringDetails(item.dataset.id);
      });
    });

    // Add edit button listeners
    recurringList.querySelectorAll('.recurring-edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openRecurringModal(btn.dataset.id);
      });
    });

    // Add delete button listeners
    recurringList.querySelectorAll('.recurring-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteRecurringTransaction(btn.dataset.id);
      });
    });

    Utils.initLucide();

    // Apply stagger animation to recurring skeleton items
    Skeleton.stagger('#recurring-transactions-list-skeleton');
  }

  function calculateNextDue(rt) {
    const today = Utils.getToday();
    const startDate = rt.startDate;
    const frequency = rt.frequency;
    const endDate = rt.endDate;
    const lastGenerated = rt.lastGenerated;

    if (endDate && today > endDate) return null;

    let baseDate = lastGenerated || startDate;
    const base = new Date(baseDate);
    let next = new Date(base);

    switch (frequency) {
      case 'weekly':
        next.setDate(base.getDate() + 7);
        break;
      case 'monthly':
        next.setMonth(base.getMonth() + 1);
        break;
      case 'yearly':
        next.setFullYear(base.getFullYear() + 1);
        break;
    }

    // If next is before today, keep adding periods until we're at or after today
    while (next.toISOString().split('T')[0] < today) {
      switch (frequency) {
        case 'weekly':
          next.setDate(next.getDate() + 7);
          break;
        case 'monthly':
          next.setMonth(next.getMonth() + 1);
          break;
        case 'yearly':
          next.setFullYear(next.getFullYear() + 1);
          break;
      }
      // Check end date
      if (endDate && next.toISOString().split('T')[0] > endDate) return null;
    }

    // Check end date
    if (endDate && next.toISOString().split('T')[0] > endDate) return null;

    return next.toISOString().split('T')[0];
  }

  function openRecurringModal(recurringIdParam = null) {
    editingRecurringId = recurringIdParam;
    const categories = Storage.getCategories();
    const type = recurringIdParam ? Storage.getRecurringTransactions().find(t => t.id === recurringIdParam)?.type || 'expense' : 'expense';

    // Reset form
    recurringForm.reset();
    recurringId.value = '';
    recurringType.value = type;

    // Add input event for auto-capitalize on description
    recurringDescription.addEventListener('blur', function() {
      this.value = Utils.toTitleCase(this.value.trim());
    }, { once: true });

    // Populate categories based on type
    populateRecurringCategorySelect(categories, type);

    if (recurringIdParam) {
      recurringModalTitle.textContent = 'Edit Recurring Transaction';
      const rt = Storage.getRecurringTransactions().find(t => t.id === recurringIdParam);
      if (rt) {
        recurringId.value = rt.id;
        recurringDescription.value = rt.description;
        recurringAmount.value = rt.amount;
        recurringFrequency.value = rt.frequency;
        recurringStartDate.value = rt.startDate;
        recurringEndDate.value = rt.endDate || '';
        recurringCategory.value = rt.categoryId;
      }
    } else {
      recurringModalTitle.textContent = 'Add Recurring Transaction';
      recurringStartDate.value = Utils.getToday();
      recurringFrequency.value = 'monthly';
    }

    recurringModalOverlay.classList.add('active');
    recurringModal.classList.add('active');
  }

  function populateRecurringCategorySelect(categories, type) {
    recurringCategory.innerHTML = '';
    const categoryList = categories[type] || [];
    categoryList.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = `${cat.name}`;
      recurringCategory.appendChild(option);
    });
  }

  function closeRecurringModal() {
    recurringModalOverlay.classList.remove('active');
    recurringModal.classList.remove('active');
    editingRecurringId = null;
  }

  function deleteRecurringTransaction(id) {
    if (confirm('Are you sure you want to delete this recurring transaction?')) {
      Storage.deleteRecurringTransaction(id);
      renderRecurringTransactions();
      notifyDataChanged();
      Utils.showNotification('Recurring transaction deleted', 'error');
    }
  }

  function showRecurringDetails(id) {
    const rt = Storage.getRecurringTransactions().find(t => t.id === id);
    if (!rt) return;

    const categories = Storage.getCategories();
    const category = Utils.getCategoryById(categories, rt.categoryId);
    const typeClass = rt.type === 'income' ? 'income' : 'expense';
    const sign = rt.type === 'income' ? '+' : '-';
    const frequencyLabel = rt.frequency.charAt(0).toUpperCase() + rt.frequency.slice(1);
    const nextDue = calculateNextDue(rt);
    const nextDueFormatted = nextDue ? Utils.formatDate(nextDue) : '—';
    const endDateFormatted = rt.endDate ? Utils.formatDate(rt.endDate) : 'Never';

    document.getElementById('recurring-detail-frequency').textContent = frequencyLabel;
    document.getElementById('recurring-detail-start-date').textContent = Utils.formatDate(rt.startDate);
    document.getElementById('recurring-detail-end-date').textContent = endDateFormatted;
    document.getElementById('recurring-detail-next-due').textContent = nextDueFormatted;
    document.getElementById('recurring-detail-category').textContent = category?.name || 'Unknown';
    document.getElementById('recurring-detail-description').textContent = rt.description;
    document.getElementById('recurring-detail-type').innerHTML = `<span class="type-badge ${typeClass}">${rt.type}</span>`;
    document.getElementById('recurring-detail-amount').textContent = `${sign}${Utils.formatCurrency(rt.amount)}`;
    document.getElementById('recurring-detail-amount').className = `stat-value ${typeClass}`;

    currentRecurringTransaction = rt;

    recurringDetailsEditBtn.onclick = () => {
      closeRecurringDetailsModal();
      openRecurringModal(rt.id);
    };

    recurringDetailsDeleteBtn.onclick = () => {
      closeRecurringDetailsModal();
      deleteRecurringTransaction(rt.id);
    };

    recurringDetailsModalOverlay.classList.add('active');
    recurringDetailsModal.classList.add('active');
    Utils.initLucide();
  }

  function closeRecurringDetailsModal() {
    recurringDetailsModalOverlay.classList.remove('active');
    recurringDetailsModal.classList.remove('active');
    currentRecurringTransaction = null;
  }

  async function handleGenerateDue(showNotification = true) {
    const generated = Storage.generateDueRecurringTransactions();
    if (generated.length > 0) {
      renderRecurringTransactions();
      renderTransactions();
      notifyDataChanged();
      if (showNotification) {
        Utils.showNotification(`Generated ${generated.length} transaction(s) from recurring templates`, 'success');
      }
    } else if (showNotification) {
      Utils.showNotification('No transactions due to generate', 'info');
    }
  }

  // ===========================================
  // Event Listeners - Recurring
  // ===========================================
  generateDueBtn.addEventListener('click', handleGenerateDue);

  recurringModalClose.addEventListener('click', closeRecurringModal);
  recurringCancelBtn.addEventListener('click', closeRecurringModal);
  recurringModalOverlay.addEventListener('click', closeRecurringModal);

  recurringDetailsModalClose.addEventListener('click', closeRecurringDetailsModal);
  recurringDetailsCloseBtn.addEventListener('click', closeRecurringDetailsModal);
  recurringDetailsModalOverlay.addEventListener('click', closeRecurringDetailsModal);

  recurringType.addEventListener('change', () => {
    const categories = Storage.getCategories();
    populateRecurringCategorySelect(categories, recurringType.value);
  });

  recurringForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const description = Utils.toTitleCase(recurringDescription.value.trim());
    const amount = parseFloat(recurringAmount.value);
    const startDate = recurringStartDate.value;
    const endDate = recurringEndDate.value || null;
    const frequency = recurringFrequency.value;

    // Validate amount
    const amountValidation = Utils.validateAmount(amount);
    if (!amountValidation.valid) {
      Utils.showNotification(amountValidation.message, 'error');
      recurringAmount.focus();
      return;
    }

    // Validate start date
    const startDateValidation = Utils.validateDate(startDate);
    if (!startDateValidation.valid) {
      Utils.showNotification(startDateValidation.message, 'error');
      recurringStartDate.focus();
      return;
    }

    // Validate end date if provided
    if (endDate) {
      const endDateValidation = Utils.validateDate(endDate);
      if (!endDateValidation.valid) {
        Utils.showNotification(endDateValidation.message, 'error');
        recurringEndDate.focus();
        return;
      }
      if (endDate < startDate) {
        Utils.showNotification('End date cannot be before start date', 'error');
        recurringEndDate.focus();
        return;
      }
    }

    // Use shared validation utility
    const recurringTransaction = {
      id: editingRecurringId || Storage.generateUniqueId('recurring'),
      type: recurringType.value,
      categoryId: recurringCategory.value,
      description: description,
      amount: amount,
      frequency: frequency,
      startDate: startDate,
      endDate: endDate
    };

    const validation = Utils.validateRecurringTransaction(recurringTransaction);
    if (!validation.valid) {
      Utils.showNotification(validation.errors.join(', '), 'error');
      return;
    }

    if (editingRecurringId) {
      Storage.updateRecurringTransaction(editingRecurringId, recurringTransaction);
      Utils.showNotification('Recurring transaction updated', 'success');
    } else {
      Storage.addRecurringTransaction(recurringTransaction);
      Utils.showNotification('Recurring transaction added', 'success');
    }

    closeRecurringModal();
    renderRecurringTransactions();
    notifyDataChanged();
  });

  // FAB Dropdown handling (mobile only)
  const fabDropdown = document.getElementById('fab-dropdown');
  const fabDropdownMenu = document.getElementById('fab-dropdown-menu');
  const fabBtn = fabDropdown?.querySelector('.fab');

  function closeFabDropdown() {
    if (fabDropdown) {
      fabDropdown.setAttribute('aria-expanded', 'false');
      fabDropdownMenu.hidden = true;
    }
  }

  function openFabDropdown() {
    if (!fabDropdown || !fabBtn) return;

    // Container is already positioned by fab.js - don't reposition it
    // The dropdown menu is absolutely positioned relative to the container

    fabDropdown.setAttribute('aria-expanded', 'true');
    fabDropdownMenu.hidden = false;

    // Force layout to measure menu
    const menuRect = fabDropdownMenu.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const menuWidth = menuRect.width || 120;
    const menuHeight = menuRect.height || 120;

    // Get container position (same as FAB position since FAB fills container)
    const containerRect = fabDropdown.getBoundingClientRect();

    // Check all 4 directions for best fit (no overflow)
    const spaceLeft = containerRect.left;
    const spaceRight = viewportWidth - containerRect.right;
    const spaceTop = containerRect.top;
    const spaceBottom = viewportHeight - containerRect.bottom;

    // Determine horizontal direction - prefer side with more space
    const openLeft = spaceLeft >= spaceRight && spaceLeft >= menuWidth + 16;
    const openRight = spaceRight >= menuWidth + 16;
    const useLeft = openLeft || !openRight;

    // Determine vertical direction - prefer direction with more space
    const openUp = spaceTop >= spaceBottom && spaceTop >= menuHeight + 16;
    const openDown = spaceBottom >= menuHeight + 16;
    const useTop = openUp || !openDown;

    // CSS: default menu extends leftward/upward; data-side="left" extends
    // rightward, data-position="top" opens downward
    if (useLeft) {
      fabDropdown.removeAttribute('data-side');
    } else {
      fabDropdown.setAttribute('data-side', 'left');
    }

    if (useTop) {
      fabDropdown.removeAttribute('data-position');
    } else {
      fabDropdown.setAttribute('data-position', 'top');
    }
  }

  function toggleFabDropdown() {
    const isExpanded = fabDropdown.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      closeFabDropdown();
    } else {
      openFabDropdown();
    }
  }

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (fabDropdown && !fabDropdown.contains(e.target)) {
      closeFabDropdown();
    }
  });

  // Handle dropdown item clicks
  fabDropdownMenu?.addEventListener('click', (e) => {
    const item = e.target.closest('.fab-dropdown-item');
    if (!item) return;

    const action = item.dataset.action;
    closeFabDropdown();

    if (action === 'add-transaction') {
      openModal();
    } else if (action === 'add-recurring') {
      openRecurringModal();
    }
  });

  // Header add-button dropdown (desktop only, mirrors bottom-nav More menu rules)
  const headerDropdown = document.getElementById('header-dropdown');
  const headerDropdownMenu = document.getElementById('header-dropdown-menu');

  function closeHeaderDropdown() {
    if (headerDropdown) {
      headerDropdown.setAttribute('aria-expanded', 'false');
      headerDropdownMenu.hidden = true;
    }
  }

  function toggleHeaderDropdown() {
    const isExpanded = headerDropdown.getAttribute('aria-expanded') === 'true';
    headerDropdown.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
    headerDropdownMenu.hidden = !isExpanded;
  }

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (headerDropdown && !headerDropdown.contains(e.target)) {
      closeHeaderDropdown();
    }
  });

  // Close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && headerDropdown?.getAttribute('aria-expanded') === 'true') {
      closeHeaderDropdown();
    }
  });

  // Close when shrinking below desktop width
  window.addEventListener('resize', () => {
    if (window.innerWidth <= 64 * parseFloat(getComputedStyle(document.documentElement).fontSize)) {
      closeHeaderDropdown();
    }
  });

  // Handle menu item clicks
  headerDropdownMenu?.addEventListener('click', (e) => {
    const item = e.target.closest('.header-dropdown-item');
    if (!item) return;

    const action = item.dataset.action;
    closeHeaderDropdown();

    if (action === 'add-transaction') {
      openModal();
    } else if (action === 'add-recurring') {
      openRecurringModal();
    }
  });

  // ===========================================
  // Event Listeners - Normal Transactions (restored from HEAD)
  // ===========================================
  // On mobile and tablet (up to 64rem), FAB toggles dropdown; on desktop, header button toggles the header dropdown
  addTransactionBtn.addEventListener('click', (e) => {
    const isMobileOrTablet = window.innerWidth <= 64 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (isMobileOrTablet && fabDropdown) {
      toggleFabDropdown();
    } else if (!isMobileOrTablet && headerDropdown) {
      toggleHeaderDropdown();
    } else {
      openModal();
    }
  });

  modalClose.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', closeModal);

  detailsModalClose.addEventListener('click', closeDetailsModal);
  detailsCloseBtn.addEventListener('click', closeDetailsModal);
  detailsModalOverlay.addEventListener('click', closeDetailsModal);

  transType.addEventListener('change', () => {
    const categories = Storage.getCategories();
    populateCategorySelect(categories, transType.value);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const descriptionEl = document.getElementById('trans-description');
    const description = Utils.toTitleCase(descriptionEl.value.trim());
    const amountInput = document.getElementById('trans-amount');
    const amount = parseFloat(amountInput.value);
    const dateInput = document.getElementById('trans-date');
    const dateValue = dateInput.value;

    // Validate amount
    const amountValidation = Utils.validateAmount(amount);
    if (!amountValidation.valid) {
      Utils.showNotification(amountValidation.message, 'error');
      amountInput.focus();
      return;
    }

    // Validate date
    const dateValidation = Utils.validateDate(dateValue);
    if (!dateValidation.valid) {
      Utils.showNotification(dateValidation.message, 'error');
      dateInput.focus();
      return;
    }

    // Use shared validation utility
    const transaction = {
      id: editingTransactionId || Storage.generateUniqueId('transaction'),
      type: transType.value,
      categoryId: transCategory.value,
      description: description,
      amount: amount,
      date: dateValue
    };

    const validation = Utils.validateTransaction(transaction);
    if (!validation.valid) {
      Utils.showNotification(validation.errors.join(', '), 'error');
      return;
    }

    if (editingTransactionId) {
      Storage.updateTransaction(editingTransactionId, transaction);
      Utils.showNotification('Transaction updated', 'success');
    } else {
      Storage.addTransaction(transaction);
      Utils.showNotification('Transaction added', 'success');
    }

    closeModal();
    renderTransactions();
    notifyDataChanged();
  });

  function updateClearFiltersVisibility() {
    const hasFilters = searchFilter.value.trim() !== '' ||
      typeFilter.value !== 'all' ||
      categoryFilter.value !== 'all' ||
      dateStart.value !== '' ||
      dateEnd.value !== '';
    clearFiltersBtn.hidden = !hasFilters;
  }

  function applyFilters() {
    renderTransactions();
    updateClearFiltersVisibility();
  }

  [typeFilter, categoryFilter, dateStart, dateEnd].forEach(filter => {
    filter.addEventListener('change', applyFilters);
  });

  searchFilter.addEventListener('input', applyFilters);

  // ===========================================
  // Search Autocomplete
  // ===========================================
  const searchAutocomplete = document.querySelector('.search-autocomplete');
  const searchSuggestions = document.getElementById('search-suggestions');
  let suggestionItems = [];
  let activeIndex = -1;

  function buildSuggestions(query) {
    const normalizedQuery = query.toLowerCase().replace(/\s+/g, ' ').trim();
    if (normalizedQuery.length < 2) {
      closeSuggestions();
      return;
    }

    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();

    // Make categories available to renderSuggestions
    buildSuggestions.categories = categories;

    const matches = [];
    for (const t of transactions) {
      const category = Utils.getCategoryById(categories, t.categoryId);
      const categoryName = category?.name || '';
      const typeLabel = t.type === 'income' ? 'income' : 'expense';
      const amountStr = t.amount.toString();
      const formattedAmount = Utils.formatCurrency(t.amount);
      const rawDate = t.date;
      const formattedDate = Utils.formatDate(t.date);
      const description = t.description;

      const fields = [
        { text: description, rank: 0, field: 'description' },
        { text: categoryName, rank: 1, field: 'category' },
        { text: typeLabel, rank: 2, field: 'type' },
        { text: amountStr, rank: 3, field: 'amount' },
        { text: formattedAmount, rank: 3, field: 'amount' },
        { text: rawDate, rank: 3, field: 'date' },
        { text: formattedDate, rank: 3, field: 'date' }
      ];

      let bestMatch = null;
      for (const f of fields) {
        const normalizedText = f.text.toLowerCase().replace(/\s+/g, ' ').trim();
        if (normalizedText.includes(normalizedQuery)) {
          bestMatch = { ...f, originalText: f.text };
          break;
        }
      }

      if (bestMatch) {
        matches.push({ transaction: t, match: bestMatch, rank: bestMatch.rank });
      }
    }

    // Sort by rank, then by date descending (newest first)
    matches.sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return new Date(b.transaction.date) - new Date(a.transaction.date);
    });

    // Deduplicate by transaction id
    const seen = new Set();
    suggestionItems = [];
    for (const m of matches) {
      if (!seen.has(m.transaction.id)) {
        seen.add(m.transaction.id);
        suggestionItems.push(m);
        if (suggestionItems.length >= 8) break;
      }
    }

    renderSuggestions(normalizedQuery);
  }

  function highlightMatch(text, query) {
    // Skip highlight if query contains HTML special chars that could break escaping
    if (/[&<>]/.test(query)) return Utils.escapeHtml(text);

    const escaped = Utils.escapeHtml(text);
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'i');
    return escaped.replace(regex, '<mark>$1</mark>');
  }

  function renderSuggestions(query) {
    if (suggestionItems.length === 0) {
      searchSuggestions.innerHTML = '<div class="search-suggestion-empty" role="option">No results found</div>';
      searchSuggestions.hidden = false;
      searchFilter.setAttribute('aria-expanded', 'true');
      activeIndex = -1;
      return;
    }

    searchSuggestions.innerHTML = suggestionItems.map((item, i) => {
      const t = item.transaction;
      const category = Utils.getCategoryById(categories, t.categoryId);
      const categoryName = category?.name || 'Unknown';
      const typeClass = t.type === 'income' ? 'income' : 'expense';
      const sign = t.type === 'income' ? '+' : '-';

      // Determine which field to highlight
      let descHtml = Utils.escapeHtml(t.description);
      let catHtml = Utils.escapeHtml(categoryName);
      let typeHtml = Utils.escapeHtml(t.type === 'income' ? 'Income' : 'Expense');
      let amountHtml = `${sign}${Utils.formatCurrency(t.amount)}`;
      let dateHtml = Utils.escapeHtml(Utils.formatDate(t.date));

      const hitField = item.match.field;
      if (hitField === 'description') {
        descHtml = highlightMatch(t.description, query);
      } else if (hitField === 'category') {
        catHtml = highlightMatch(categoryName, query);
      } else if (hitField === 'type') {
        typeHtml = highlightMatch(t.type === 'income' ? 'Income' : 'Expense', query);
      } else if (hitField === 'amount') {
        amountHtml = highlightMatch(`${sign}${Utils.formatCurrency(t.amount)}`, query);
      } else if (hitField === 'date') {
        dateHtml = highlightMatch(Utils.formatDate(t.date), query);
      }

      return `
        <div class="search-suggestion" id="search-suggestion-${i}" role="option" data-id="${t.id}" data-index="${i}"
          aria-selected="${i === activeIndex}">
          <div class="search-suggestion-main">
            <div class="search-suggestion-desc">${descHtml}</div>
            <div class="search-suggestion-cat">${catHtml}</div>
          </div>
          <div class="search-suggestion-meta">
            <div class="search-suggestion-date">${dateHtml}</div>
            <div class="search-suggestion-amount ${typeClass}">${amountHtml}</div>
          </div>
        </div>
      `;
    }).join('');

    searchSuggestions.hidden = false;
    searchFilter.setAttribute('aria-expanded', 'true');

    // Add mousedown listeners (not click — avoids blur race)
    searchSuggestions.querySelectorAll('.search-suggestion').forEach(el => {
      el.addEventListener('mousedown', (e) => {
        e.preventDefault(); // Prevent input blur
        const index = parseInt(el.dataset.index, 10);
        chooseSuggestion(index);
      });
    });
  }

  function updateActive() {
    const options = searchSuggestions.querySelectorAll('.search-suggestion[role="option"]');
    options.forEach((opt, i) => {
      const isActive = i === activeIndex;
      opt.classList.toggle('active', isActive);
      opt.setAttribute('aria-selected', isActive);
    });
    searchFilter.setAttribute('aria-activedescendant', activeIndex >= 0 ? `search-suggestion-${activeIndex}` : '');

    if (activeIndex >= 0) {
      const activeEl = searchSuggestions.querySelector(`#search-suggestion-${activeIndex}`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function chooseSuggestion(index) {
    if (index < 0 || index >= suggestionItems.length) return;
    const t = suggestionItems[index].transaction;
    closeSuggestions();
    showDetails(t.id);
  }

  function closeSuggestions() {
    searchSuggestions.hidden = true;
    searchFilter.setAttribute('aria-expanded', 'false');
    searchFilter.removeAttribute('aria-activedescendant');
    activeIndex = -1;
  }

  // Debounced input handler for suggestions
  const debouncedBuildSuggestions = Utils.debounce((query) => buildSuggestions(query), 250);
  searchFilter.addEventListener('input', (e) => {
    debouncedBuildSuggestions(e.target.value);
  });

  // Keyboard navigation
  searchFilter.addEventListener('keydown', (e) => {
    if (searchSuggestions.hidden) return;

    const maxIndex = suggestionItems.length - 1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, maxIndex);
      updateActive();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, -1);
      updateActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0) {
        chooseSuggestion(activeIndex);
      } else {
        closeSuggestions();
      }
    } else if (e.key === 'Escape') {
      closeSuggestions();
    }
  });

  // Click outside to close
  document.addEventListener('click', (e) => {
    if (searchAutocomplete && !searchAutocomplete.contains(e.target)) {
      closeSuggestions();
    }
  });

  // Also close suggestions when Clear Filters is clicked
  clearFiltersBtn.addEventListener('click', () => {
    closeSuggestions();
    searchFilter.value = '';
    typeFilter.value = 'all';
    categoryFilter.value = 'all';
    dateStart.value = '';
    dateEnd.value = '';
    applyFilters();
  });

  updateClearFiltersVisibility();

  typeFilter.addEventListener('change', () => {
    const categories = Storage.getCategories();
    populateCategoryFilter(categories, typeFilter.value);
  });

  // ===========================================
  // Skeleton Loading
  // ===========================================
  function hideSkeletons() {
    Skeleton.hideSection('#filter-group-skeleton', () => {}, '#filter-group');
    Skeleton.hideSection('#transactions-tabs-skeleton', () => {}, '#transactions-tabs');
    Skeleton.hideSection('#recurring-header-skeleton', () => {}, '#recurring-header');
    Skeleton.hideSection('#mobile-transactions-list-skeleton', () => {}, '#mobile-transactions-list');
    Skeleton.hideSection('#recurring-transactions-list-skeleton', () => {
      Skeleton.unregisterSection();
    }, '#recurring-transactions-list');
  }

  // ===========================================
  // Initial Render
  // ===========================================
  Skeleton.registerSection();
  renderTransactions();
  renderRecurringTransactions();

  // Generate due transactions on page load (silent)
  handleGenerateDue(false);

  // Hide skeletons after initial render
  hideSkeletons();
});