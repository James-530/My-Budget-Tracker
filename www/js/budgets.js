// Budgets page functionality
import { Skeleton } from './utils/skeleton.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check if we're on budgets page
  if (!document.getElementById('budget-cards')) return;

  const budgetCards = document.getElementById('budget-cards');
  // Get the visible add button (FAB on mobile, header button on desktop)
  const addBudgetBtn = (() => {
    const buttons = document.querySelectorAll('#add-budget-btn');
    for (const btn of buttons) {
      if (window.getComputedStyle(btn).display !== 'none') return btn;
    }
    return buttons[0];
  })();
  const modalOverlay = document.getElementById('budget-modal-overlay');
  const modal = document.getElementById('budget-modal');
  const modalClose = document.getElementById('budget-modal-close');
  const cancelBtn = document.getElementById('budget-cancel-btn');
  const form = document.getElementById('budget-form');
  const modalTitle = document.getElementById('budget-modal-title');
  const budgetCategory = document.getElementById('budget-category');

  let editingBudgetId = null;

  function renderBudgets() {
    const budgets = Storage.getBudgets();
    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();

    // Update summary cards
    const totalBudgeted = budgets.reduce((sum, b) => sum + b.amount, 0);
    let totalSpent = 0;

    budgets.forEach(budget => {
      const budgetTransactions = transactions.filter(t =>
        t.type === 'expense' &&
        t.categoryId === budget.categoryId &&
        isWithinPeriod(t.date, budget.period)
      );
      totalSpent += budgetTransactions.reduce((sum, t) => sum + t.amount, 0);
    });

    const totalRemaining = totalBudgeted - totalSpent;

    const formattedBudgeted = Utils.formatCurrencyCompact(totalBudgeted);
    const formattedSpent = Utils.formatCurrencyCompact(totalSpent);
    const formattedRemaining = Utils.formatCurrencyCompact(totalRemaining);

    const totalBudgetedEl = document.getElementById('total-budgeted');
    const totalSpentEl = document.getElementById('total-spent');
    const totalRemainingEl = document.getElementById('total-remaining');

    totalBudgetedEl.textContent = formattedBudgeted;
    totalBudgetedEl.title = formattedBudgeted;

    totalSpentEl.textContent = formattedSpent;
    totalSpentEl.title = formattedSpent;

    totalRemainingEl.textContent = formattedRemaining;
    totalRemainingEl.title = formattedRemaining;

    // Render budget cards
    if (budgets.length === 0) {
      budgetCards.innerHTML = '<p class="empty-state">No budgets created yet. Click "+ Add" to create your first budget.</p>';
      return;
    }

    budgetCards.innerHTML = budgets.map(budget => {
      const category = Utils.getCategoryById(categories, budget.categoryId);
      const budgetTransactions = transactions.filter(t =>
        t.type === 'expense' &&
        t.categoryId === budget.categoryId &&
        isWithinPeriod(t.date, budget.period)
      );
      const spent = budgetTransactions.reduce((sum, t) => sum + t.amount, 0);
      const remaining = budget.amount - spent;
      const percentage = budget.amount > 0 ? (spent / budget.amount * 100) : 0;

      let progressClass = 'normal';
      if (percentage >= 100) progressClass = 'danger';
      else if (percentage >= 80) progressClass = 'warning';

      return `
        <div class="budget-card">
          <div class="budget-card-header">
            <div class="budget-card-info">
              <h3>${budget.name || category?.name || 'Unknown Category'}</h3>
              <span class="category">${budget.period.charAt(0).toUpperCase() + budget.period.slice(1)}</span>
            </div>
            <div class="budget-card-actions">
              <button class="action-btn edit-btn" data-id="${budget.id}">${Utils.getIcon('edit', 1)}</button>
              <button class="action-btn delete delete-btn" data-id="${budget.id}">${Utils.getIcon('delete', 1)}</button>
            </div>
          </div>
          <div class="budget-progress">
            <div class="budget-progress-bar ${progressClass}" style="width: ${Math.min(percentage, 100)}%"></div>
          </div>
          <div class="budget-card-footer">
            <span class="spent" title="${Utils.formatCurrencyCompact(spent)}">Spent: ${Utils.formatCurrencyCompact(spent)}</span>
            <span class="remaining" title="${remaining >= 0 ? Utils.formatCurrencyCompact(remaining) : '-' + Utils.formatCurrencyCompact(Math.abs(remaining))}">${remaining >= 0 ? 'Remaining' : 'Over'}: ${Utils.formatCurrencyCompact(Math.abs(remaining))}</span>
          </div>
        </div>
      `;
    }).join('');

    // Add event listeners
    document.querySelectorAll('.budget-card .edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openModal(btn.dataset.id));
    });
    document.querySelectorAll('.budget-card .delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteBudget(btn.dataset.id));
    });

    // Initialize Lucide icons for dynamically added content
    Utils.initLucide();

    // Apply stagger animation to budget skeleton items
    Skeleton.stagger('#budget-cards-skeleton');
  }

  function isWithinPeriod(dateStr, period) {
    const date = new Date(dateStr);
    const now = new Date();

    switch (period) {
      case 'weekly': {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay() + 1); // Monday
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        return date >= weekStart && date <= weekEnd;
      }
      case 'monthly': {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return date >= monthStart && date <= monthEnd;
      }
      case 'yearly': {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const yearEnd = new Date(now.getFullYear(), 11, 31);
        return date >= yearStart && date <= yearEnd;
      }
      default:
        return true;
    }
  }

  function openModal(budgetId = null) {
    editingBudgetId = budgetId;
    const categories = Storage.getCategories();

    form.reset();
    document.getElementById('budget-id').value = '';
    document.getElementById('budget-name').value = '';
    populateCategorySelect(categories);

    if (budgetId) {
      modalTitle.textContent = 'Edit Budget';
      const budget = Storage.getBudgets().find(b => b.id === budgetId);
      if (budget) {
        document.getElementById('budget-id').value = budget.id;
        document.getElementById('budget-name').value = budget.name || '';
        document.getElementById('budget-amount').value = budget.amount;
        document.getElementById('budget-period').value = budget.period;
        budgetCategory.value = budget.categoryId;
      }
    } else {
      modalTitle.textContent = 'Add Budget';
    }

    modalOverlay.classList.add('active');
    modal.classList.add('active');
  }

  function populateCategorySelect(categories) {
    budgetCategory.innerHTML = '';
    // Only expense categories for budgets
    categories.expense.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = `${cat.name}`;
      budgetCategory.appendChild(option);
    });
  }

  function closeModal() {
    modalOverlay.classList.remove('active');
    modal.classList.remove('active');
    editingBudgetId = null;
  }

  function deleteBudget(id) {
    if (confirm('Are you sure you want to delete this budget?')) {
      Storage.deleteBudget(id);
      renderBudgets();
      notifyDataChanged();
      Utils.showNotification('Budget deleted', 'error');
    }
  }

  function notifyDataChanged() {
    window.dispatchEvent(new CustomEvent('lago-data-changed'));
  }

  // FAB Dropdown handling (mobile & tablet)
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

    fabDropdown.setAttribute('aria-expanded', 'true');
    fabDropdownMenu.hidden = false;

    // Force layout to measure menu
    const menuRect = fabDropdownMenu.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const menuWidth = menuRect.width || 120;
    const menuHeight = menuRect.height || 120;

    const containerRect = fabDropdown.getBoundingClientRect();

    const spaceLeft = containerRect.left;
    const spaceRight = viewportWidth - containerRect.right;
    const spaceTop = containerRect.top;
    const spaceBottom = viewportHeight - containerRect.bottom;

    const openLeft = spaceLeft >= spaceRight && spaceLeft >= menuWidth + 16;
    const openRight = spaceRight >= menuWidth + 16;
    const useLeft = openLeft || !openRight;

    const openUp = spaceTop >= spaceBottom && spaceTop >= menuHeight + 16;
    const openDown = spaceBottom >= menuHeight + 16;
    const useTop = openUp || !openDown;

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

    if (action === 'add-budget') {
      openModal();
    }
  });

  // Event listeners
  // On mobile/tablet, FAB toggles dropdown; on desktop, header button opens modal directly
  addBudgetBtn.addEventListener('click', (e) => {
    const isMobileOrTablet = window.innerWidth <= 64 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (isMobileOrTablet && fabDropdown) {
      toggleFabDropdown();
    } else {
      openModal();
    }
  });

  modalClose.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', closeModal);

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nameInput = document.getElementById('budget-name');
    const budgetName = nameInput.value.trim();
    const amountInput = document.getElementById('budget-amount');
    const amount = parseFloat(amountInput.value);
    const selectedPeriod = document.getElementById('budget-period').value;

    // Validate name is not empty or whitespace-only
    if (!budgetName) {
      Utils.showNotification('Budget name cannot be empty', 'error');
      nameInput.focus();
      return;
    }

    // Validate amount
    const amountValidation = Utils.validateAmount(amount);
    if (!amountValidation.valid) {
      Utils.showNotification(amountValidation.message, 'error');
      amountInput.focus();
      return;
    }

    // Validate category exists
    const selectedCategoryId = budgetCategory.value;
    const categories = Storage.getCategories();
    const categoryExists = Utils.getCategoryById(categories, selectedCategoryId);
    if (!categoryExists) {
      Utils.showNotification('Please select a valid category', 'error');
      budgetCategory.focus();
      return;
    }

    // Check for duplicate budget (same category and period)
    const budgets = Storage.getBudgets();
    const isDuplicate = budgets.some(b =>
      b.categoryId === selectedCategoryId &&
      b.period === selectedPeriod &&
      (!editingBudgetId || b.id !== editingBudgetId)
    );
    if (isDuplicate) {
      Utils.showNotification(`You already have a ${selectedPeriod} budget for ${categoryExists.name}`, 'error');
      budgetCategory.focus();
      return;
    }

    const budget = {
      id: editingBudgetId || Storage.generateUniqueId('budget'),
      categoryId: selectedCategoryId,
      amount: amount,
      period: selectedPeriod,
      name: budgetName
    };

    // Use shared validation utility
    const validation = Utils.validateBudget(budget);
    if (!validation.valid) {
      Utils.showNotification(validation.errors.join(', '), 'error');
      return;
    }

    if (editingBudgetId) {
      Storage.updateBudget(editingBudgetId, budget);
      Utils.showNotification('Budget updated', 'success');
    } else {
      Storage.addBudget(budget);
      Utils.showNotification('Budget added', 'success');
    }

    closeModal();
    renderBudgets();
    notifyDataChanged();
  });

  // Skeleton Loading
  function hideSkeletons() {
    Skeleton.hideSection('#budgets-overview-header-skeleton', () => {}, '#budgets-overview-header');
    Skeleton.hideSection('#budget-overview-skeleton', () => {}, '#budget-overview');
    Skeleton.hideSection('#budgets-list-header-skeleton', () => {}, '#budgets-list-header');
    Skeleton.hideSection('#budget-cards-skeleton', () => {
      Skeleton.unregisterSection();
    }, '#budget-cards');
  }

  // Initial render
  Skeleton.registerSection();
  renderBudgets();
  hideSkeletons();
});