// Categories page functionality
import { Skeleton } from './utils/skeleton.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check if we're on categories page
  if (!document.getElementById('income-category-grid')) return;

  const incomeGrid = document.getElementById('income-category-grid');
  const expenseGrid = document.getElementById('expense-category-grid');
  const tabButtons = document.querySelectorAll('.tab-btn');
  // Get the visible add button (FAB on mobile, header button on desktop)
  const addCategoryBtn = (() => {
    const buttons = document.querySelectorAll('#add-category-btn');
    for (const btn of buttons) {
      if (window.getComputedStyle(btn).display !== 'none') return btn;
    }
    return buttons[0];
  })();
  const modalOverlay = document.getElementById('category-modal-overlay');
  const modal = document.getElementById('category-modal');
  const modalClose = document.getElementById('category-modal-close');
  const cancelBtn = document.getElementById('category-cancel-btn');
  const form = document.getElementById('category-form');
  const modalTitle = document.getElementById('category-modal-title');

  let editingCategory = null; // { type, id }
  let activeTab = 'income';

  function renderCategories() {
    const categories = Storage.getCategories();

    // Income categories
    if (categories.income.length === 0) {
      incomeGrid.innerHTML = '<p class="empty-state">No income categories yet</p>';
    } else {
      incomeGrid.innerHTML = categories.income.map(cat => `
        <div class="category-card" data-id="${cat.id}">
          <div class="category-icon" style="color: ${cat.color}">${Utils.getIcon(cat.icon, 2.25)}</div>
          <h3 class="category-name">${cat.name}</h3>
          <div class="category-actions">
            <button class="action-btn edit-btn" data-id="${cat.id}" data-type="income">${Utils.getIcon('edit', 1)}</button>
            <button class="action-btn delete delete-btn" data-id="${cat.id}" data-type="income">${Utils.getIcon('delete', 1)}</button>
          </div>
        </div>
      `).join('');
    }

    // Expense categories
    if (categories.expense.length === 0) {
      expenseGrid.innerHTML = '<p class="empty-state">No expense categories yet</p>';
    } else {
      expenseGrid.innerHTML = categories.expense.map(cat => `
        <div class="category-card" data-id="${cat.id}">
          <div class="category-icon" style="color: ${cat.color}">${Utils.getIcon(cat.icon, 2.25)}</div>
          <h3 class="category-name">${cat.name}</h3>
          <div class="category-actions">
            <button class="action-btn edit-btn" data-id="${cat.id}" data-type="expense">${Utils.getIcon('edit', 1)}</button>
            <button class="action-btn delete delete-btn" data-id="${cat.id}" data-type="expense">${Utils.getIcon('delete', 1)}</button>
          </div>
        </div>
      `).join('');
    }

    // Add event listeners
    document.querySelectorAll('.category-card .edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openModal(btn.dataset.type, btn.dataset.id));
    });
    document.querySelectorAll('.category-card .delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteCategory(btn.dataset.type, btn.dataset.id));
    });

    // Initialize Lucide icons for dynamically added content
    Utils.initLucide();

    // Apply stagger cascade to category list skeletons
    Skeleton.stagger('#income-category-grid-skeleton');
    Skeleton.stagger('#expense-category-grid-skeleton');
  }

  function openModal(type, categoryId = null) {
    editingCategory = categoryId ? { type, id: categoryId } : { type, id: null };
    const categories = Storage.getCategories();

    form.reset();
    document.getElementById('category-id').value = '';
    document.getElementById('category-type').value = type;

    // Add input event for auto-capitalize on category name
    const nameInput = document.getElementById('category-name');
    nameInput.addEventListener('blur', function() {
      this.value = Utils.toTitleCase(this.value.trim());
    });

    if (categoryId) {
      modalTitle.textContent = 'Edit Category';
      const category = categories[type].find(c => c.id === categoryId);
      if (category) {
        document.getElementById('category-id').value = category.id;
        document.getElementById('category-name').value = category.name;
        document.getElementById('category-icon').value = category.icon;
        document.getElementById('category-color').value = category.color;
      }
    } else {
      modalTitle.textContent = 'Add Category';
    }

    modalOverlay.classList.add('active');
    modal.classList.add('active');
  }

  function closeModal() {
    modalOverlay.classList.remove('active');
    modal.classList.remove('active');
    editingCategory = null;
  }

  function deleteCategory(type, id) {
    if (confirm('Are you sure you want to delete this category?')) {
      Storage.deleteCategory(type, id);
      renderCategories();
      notifyDataChanged();
      Utils.showNotification('Category deleted', 'error');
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

    if (action === 'add-category') {
      openModal(activeTab);
    }
  });

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.getElementById(`${btn.dataset.tab}-categories`).classList.add('active');

      activeTab = btn.dataset.tab;
    });
  });

  // Event listeners
  // On mobile/tablet, FAB toggles dropdown; on desktop, header button opens modal directly
  addCategoryBtn.addEventListener('click', (e) => {
    const isMobileOrTablet = window.innerWidth <= 64 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (isMobileOrTablet && fabDropdown) {
      toggleFabDropdown();
    } else {
      openModal(activeTab);
    }
  });

  modalClose.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', closeModal);

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const categoryNameEl = document.getElementById('category-name');
    const categoryIconEl = document.getElementById('category-icon');
    const categoryColorEl = document.getElementById('category-color');
    const categoryName = Utils.toTitleCase(categoryNameEl.value.trim());
    const categoryIcon = categoryIconEl.value.trim() || 'other';
    const categoryColor = categoryColorEl.value.trim() || (editingCategory.type === 'income' ? '#22C55E' : '#EF4444');

    // Validate category name
    if (!categoryName) {
      Utils.showNotification('Category name cannot be empty', 'error');
      categoryNameEl.focus();
      return;
    }

    // Validate icon is not empty
    if (!categoryIcon) {
      Utils.showNotification('Please select an icon', 'error');
      categoryIconEl.focus();
      return;
    }

    const category = {
      id: editingCategory.id || Storage.generateUniqueId('category'),
      name: categoryName,
      icon: categoryIcon,
      color: categoryColor,
      type: editingCategory.type
    };

    // Client-side validation
    const validation = Utils.validateCategory(category);
    if (!validation.valid) {
      Utils.showNotification(validation.errors.join(', '), 'error');
      return;
    }

    if (editingCategory.id) {
      Storage.updateCategory(editingCategory.type, editingCategory.id, category);
      Utils.showNotification('Category updated', 'success');
    } else {
      Storage.addCategory(category);
      Utils.showNotification('Category added', 'success');
    }

    closeModal();
    renderCategories();
    notifyDataChanged();
  });

  // Initial render
  Skeleton.registerSection();
  renderCategories();
  Skeleton.hideSection('#categories-tabs-skeleton', () => {}, '#categories-tabs');
  Skeleton.hideSection('#income-category-grid-skeleton', () => {}, '#income-categories');
  Skeleton.hideSection('#expense-category-grid-skeleton', () => {
    Skeleton.unregisterSection();
  }, '#expense-categories');
});