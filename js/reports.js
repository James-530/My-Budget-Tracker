// Reports page functionality
import { Skeleton } from './utils/skeleton.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check if we're on reports page
  if (!document.getElementById('report-income')) return;

  const reportPeriod = document.getElementById('report-period');
  const customDateRange = document.getElementById('custom-date-range');
  const startDate = document.getElementById('start-date');
  const endDate = document.getElementById('end-date');
  const categoryChart = document.getElementById('category-chart');
  const trendChart = document.getElementById('trend-chart');
  // Chart.js draws on canvas, which cannot resolve CSS var() — resolve here
  const rootStyles = getComputedStyle(document.documentElement);
  const muted = rootStyles.getPropertyValue('--muted').trim();
  const success = rootStyles.getPropertyValue('--success').trim();
  const danger = rootStyles.getPropertyValue('--danger').trim();
  const borderColor = rootStyles.getPropertyValue('--border').trim();

  let categoryChartInstance = null;
  let trendChartInstance = null;

  function getDateRange() {
    const period = reportPeriod.value;
    const today = new Date();

    switch (period) {
      case 'week':
        return { start: Utils.getWeekStart(), end: Utils.getWeekEnd() };
      case 'month':
        return { start: Utils.getMonthStart(), end: Utils.getMonthEnd() };
      case 'quarter':
        return { start: Utils.getQuarterStart(), end: Utils.getQuarterEnd() };
      case 'year':
        return { start: Utils.getYearStart(), end: Utils.getYearEnd() };
      case 'custom':
        return { start: startDate.value, end: endDate.value };
      default:
        return { start: Utils.getMonthStart(), end: Utils.getMonthEnd() };
    }
  }

  function getPreviousPeriodRange(currentStart, currentEnd) {
    const start = new Date(currentStart);
    const end = new Date(currentEnd);
    const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - diffDays);
    return {
      start: prevStart.toISOString().split('T')[0],
      end: prevEnd.toISOString().split('T')[0]
    };
  }

  function renderReports() {
    const { start, end } = getDateRange();

    if (!start || !end) return;

    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();
    const filtered = Utils.filterByDateRange(transactions, start, end);

    const totals = Utils.calculateTotals(filtered);

    // Get previous period for comparison
    const prevRange = getPreviousPeriodRange(start, end);
    const prevFiltered = Utils.filterByDateRange(transactions, prevRange.start, prevRange.end);
    const prevTotals = Utils.calculateTotals(prevFiltered);

    // Update summary cards with compact formatting and comparison
    document.getElementById('report-income').textContent = Utils.formatCurrencyCompact(totals.income);
    document.getElementById('report-expenses').textContent = Utils.formatCurrencyCompact(totals.expenses);
    document.getElementById('report-savings').textContent = Utils.formatCurrencyCompact(totals.balance);
    document.getElementById('report-savings-rate').textContent = `${totals.savingsRate.toFixed(1)}%`;

    // Render comparison text
    renderComparison('income-comparison', totals.income, prevTotals.income, 'income');
    renderComparison('expenses-comparison', totals.expenses, prevTotals.expenses, 'expense');
    renderComparison('savings-comparison', totals.balance, prevTotals.balance, 'balance');
    renderComparison('savings-rate-comparison', totals.savingsRate, prevTotals.savingsRate, 'rate');

    // Render charts
    renderCategoryChart(filtered, categories);
    renderTrendChart(transactions);
    renderBreakdownTable(filtered, categories);
  }

  function renderComparison(elementId, current, previous, type) {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (previous === 0) {
      element.textContent = current > 0 ? 'New' : '—';
      element.className = 'stat-comparison';
      return;
    }

    const change = ((current - previous) / Math.abs(previous)) * 100;
    const isPositive = change >= 0;
    const prefix = isPositive ? '+' : '';
    const sign = type === 'expense' ? (isPositive ? '▲' : '▼') : (isPositive ? '▲' : '▼');
    const colorClass = (isPositive && type !== 'expense') || (!isPositive && type === 'expense') ? 'positive' : 'negative';

    element.textContent = `${sign} ${prefix}${Math.abs(change).toFixed(1)}% vs previous period`;
    element.className = `stat-comparison ${colorClass}`;
  }

  function renderCategoryChart(transactions, categories) {
    const expenseTransactions = transactions.filter(t => t.type === 'expense');
    const grouped = Utils.groupByCategory(expenseTransactions, categories.expense);

    const labels = grouped.map(g => g.name);
    const data = grouped.map(g => g.total);
    const colors = grouped.map(g => g.color);

    if (categoryChartInstance) {
      categoryChartInstance.destroy();
    }

    if (labels.length === 0) {
      categoryChart.innerHTML = '<p class="empty-state" style="padding: 40px;">No expense data for this period</p>';
      return;
    }

    categoryChartInstance = new Chart(categoryChart, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: muted,
              padding: 16,
              font: { size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((context.raw / total) * 100).toFixed(1);
                return `${context.label}: ${Utils.formatCurrencyCompact(context.raw)} (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  function renderTrendChart(transactions) {
    // Get last 6 months of data
    const today = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString('en-PH', { month: 'short', year: '2-digit' }),
        start: new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0],
        end: new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0]
      });
    }

    const incomeData = [];
    const expenseData = [];

    months.forEach(m => {
      const filtered = Utils.filterByDateRange(transactions, m.start, m.end);
      const totals = Utils.calculateTotals(filtered);
      incomeData.push(totals.income);
      expenseData.push(totals.expenses);
    });

    if (trendChartInstance) {
      trendChartInstance.destroy();
    }

    // Check if there's any data
    const hasData = incomeData.some(v => v > 0) || expenseData.some(v => v > 0);
    if (!hasData) {
      trendChart.parentElement.innerHTML = '<p class="empty-state" style="padding: 40px; text-align: center;">No data for trend chart</p>';
      trendChart.remove();
      return;
    }

    trendChartInstance = new Chart(trendChart, {
      type: 'line',
      data: {
        labels: months.map(m => m.label),
        datasets: [
          {
            label: 'Income',
            data: incomeData,
            borderColor: success,
            backgroundColor: 'rgba(30, 138, 89, 0.15)',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6
          },
          {
            label: 'Expenses',
            data: expenseData,
            borderColor: danger,
            backgroundColor: 'rgba(184, 58, 58, 0.15)',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        },
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: muted,
              padding: 16,
              font: { size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                return `${context.dataset.label}: ${Utils.formatCurrency(context.raw)}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: borderColor,
              drawBorder: false
            },
            ticks: {
              color: muted
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: borderColor,
              drawBorder: false
            },
            ticks: {
              color: muted,
              callback: (value) => Utils.formatCurrencyCompact(value)
            }
          }
        }
      }
    });
  }

  function renderBreakdownTable(transactions, categories) {
    const expenseTransactions = transactions.filter(t => t.type === 'expense');
    const grouped = Utils.groupByCategory(expenseTransactions, categories.expense);

    const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
    const breakdownList = document.getElementById('category-breakdown-list');

    if (grouped.length === 0) {
      breakdownList.innerHTML = '<p class="empty-state">No expense data for this period</p>';
      return;
    }

    // Sort by amount descending
    grouped.sort((a, b) => b.total - a.total);

    breakdownList.innerHTML = grouped.map(g => {
      const percentage = totalExpenses > 0 ? ((g.total / totalExpenses) * 100).toFixed(1) : 0;
      const icon = Utils.getIcon(g.icon, 1.25);
      return `
        <div class="transaction-item" data-category-id="${g.id}" style="cursor: pointer;">
          <div class="transaction-icon" style="color: ${g.color}">${icon}</div>
          <div class="transaction-details">
            <div class="transaction-description">${Utils.escapeHtml(g.name)}</div>
            <div class="transaction-meta">
              <span class="transaction-count">${g.count} transaction${g.count !== 1 ? 's' : ''}</span>
              <span class="transaction-percentage">${percentage}%</span>
            </div>
          </div>
          <div class="transaction-amount expense">${Utils.formatCurrency(g.total)}</div>
        </div>
      `;
    }).join('');

    // Add click listeners for category details
    breakdownList.querySelectorAll('.transaction-item').forEach(item => {
      item.addEventListener('click', () => {
        showCategoryDetails(item.dataset.categoryId, transactions, categories);
      });
    });

    // Initialize Lucide icons for dynamically added content
    Utils.initLucide();
  }

  function showCategoryDetails(categoryId, transactions, categories) {
    const category = Utils.getCategoryById(categories, categoryId);
    if (!category) return;

    const { start, end } = getDateRange();
    const filtered = Utils.filterByDateRange(transactions, start, end);
    const categoryTransactions = filtered.filter(t => t.categoryId === categoryId && t.type === 'expense');
    const totalAmount = categoryTransactions.reduce((sum, t) => sum + t.amount, 0);

    // Create or get modal
    let modalOverlay = document.getElementById('category-details-modal-overlay');
    let modal = document.getElementById('category-details-modal');

    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.className = 'modal-overlay';
      modalOverlay.id = 'category-details-modal-overlay';

      modal = document.createElement('div');
      modal.className = 'modal';
      modal.id = 'category-details-modal';
      modal.style.maxWidth = '50rem';
      modal.innerHTML = `
        <div class="modal-header">
          <h2 id="category-detail-title">Category Details</h2>
          <button class="modal-close" id="category-detail-close" aria-label="Close"><i data-lucide="x" class="nav-icon"></i></button>
        </div>
        <div class="details-content" id="category-detail-content"></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="category-detail-close-btn">Close</button>
        </div>
      `;
      document.body.appendChild(modalOverlay);
      document.body.appendChild(modal);

      // Event listeners
      modalOverlay.addEventListener('click', closeCategoryDetailModal);
      document.getElementById('category-detail-close').addEventListener('click', closeCategoryDetailModal);
      document.getElementById('category-detail-close-btn').addEventListener('click', closeCategoryDetailModal);
    }

    // Populate modal content
    document.getElementById('category-detail-title').textContent = category.name;
    const content = document.getElementById('category-detail-content');
    content.innerHTML = `
      <div class="detail-item">
        <label>Category</label>
        <p>${Utils.escapeHtml(category.name)}</p>
      </div>
      <div class="detail-item">
        <label>Total Spent</label>
        <p class="stat-value expense">${Utils.formatCurrency(totalAmount)}</p>
      </div>
      <div class="detail-item">
        <label>Transactions</label>
        <p>${categoryTransactions.length}</p>
      </div>
      <div class="detail-item">
        <label>Period</label>
        <p>${Utils.formatDate(start)} - ${Utils.formatDate(end)}</p>
      </div>
      <div class="detail-item" style="grid-column: 1 / -1;">
        <label>Transaction History</label>
        <div class="transaction-list" id="category-transactions-list">
          ${categoryTransactions.length === 0
            ? '<p class="empty-state">No transactions</p>'
            : categoryTransactions.map(t => `
                <div class="transaction-item">
                  <div class="transaction-details">
                    <div class="transaction-description">${Utils.escapeHtml(t.description)}</div>
                    <div class="transaction-meta">
                      <span class="transaction-date">${Utils.formatDate(t.date)}</span>
                    </div>
                  </div>
                  <div class="transaction-amount expense">${Utils.formatCurrency(t.amount)}</div>
                </div>
              `).join('')}
        </div>
      </div>
    `;

    modalOverlay.classList.add('active');
    modal.classList.add('active');
    Utils.initLucide();
  }

  function closeCategoryDetailModal() {
    const modalOverlay = document.getElementById('category-details-modal-overlay');
    const modal = document.getElementById('category-details-modal');
    if (modalOverlay) modalOverlay.classList.remove('active');
    if (modal) modal.classList.remove('active');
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

    if (action === 'add-transaction') {
      // Navigate to transactions page
      window.location.href = 'transactions.html';
    }
  });

  // Event listeners
  reportPeriod.addEventListener('change', () => {
    customDateRange.hidden = reportPeriod.value !== 'custom';
    if (reportPeriod.value === 'custom') {
      startDate.value = Utils.getMonthStart();
      endDate.value = Utils.getToday();
    } else {
      startDate.value = '';
      endDate.value = '';
    }
    renderReports();
  });

  function onCustomDateChange() {
    if (startDate.value && endDate.value) {
      reportPeriod.value = 'custom';
      customDateRange.hidden = false;
    }
    renderReports();
  }

  startDate.addEventListener('change', onCustomDateChange);
  endDate.addEventListener('change', onCustomDateChange);

  // Initial render
  Skeleton.registerSection();
  renderReports();
  Skeleton.hideSection('#reports-controls-skeleton', () => {}, '#reports-controls');
  Skeleton.hideSection('#report-stats-skeleton', () => {}, '#report-stats');
  Skeleton.hideSection('#report-chart-skeleton', () => {}, '#report-chart');
  Skeleton.hideSection('#report-breakdown-skeleton', () => {}, '#report-breakdown');
  Skeleton.hideSection('#report-trend-skeleton', () => {
    Skeleton.unregisterSection();
  }, '#report-trend');
});