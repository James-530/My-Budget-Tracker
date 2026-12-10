// Dashboard functionality
import { Skeleton } from './utils/skeleton.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check if we're on dashboard page
  if (!document.getElementById('total-income')) return;

  const expenseChart = document.getElementById('expense-chart');
  const detailsModalOverlay = document.getElementById('details-modal-overlay');
  const detailsModal = document.getElementById('details-modal');
  const incomeExpenseChart = document.getElementById('income-expense-chart');
  const recentTransactions = document.getElementById('recent-transactions-list');
  const periodSelect = document.getElementById('dashboard-period');

  let expenseChartInstance = null;
  let incomeExpenseChartInstance = null;
  let currentPeriod = 'month';

  function getPeriodRange(period) {
    switch (period) {
      case 'month':
        return { start: Utils.getMonthStart(), end: Utils.getMonthEnd() };
      case 'last-month': {
        const date = new Date();
        date.setMonth(date.getMonth() - 1);
        const start = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
        const end = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().split('T')[0];
        return { start, end };
      }
      case 'quarter':
        return { start: Utils.getQuarterStart(), end: Utils.getQuarterEnd() };
      case 'year':
        return { start: Utils.getYearStart(), end: Utils.getYearEnd() };
      case 'all':
        return { start: null, end: null };
      default:
        return { start: Utils.getMonthStart(), end: Utils.getMonthEnd() };
    }
  }

  function filterTransactionsByPeriod(transactions, period) {
    const { start, end } = getPeriodRange(period);
    if (!start || !end) return transactions;
    return Utils.filterByDateRange(transactions, start, end);
  }

  function renderDashboard() {
    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();
    const filtered = filterTransactionsByPeriod(transactions, currentPeriod);
    const totals = Utils.calculateTotals(filtered);

    // Update stat cards with compact formatting for dashboard overview
    document.getElementById('total-income').textContent = Utils.formatCurrencyCompact(totals.income);
    document.getElementById('total-expenses').textContent = Utils.formatCurrencyCompact(totals.expenses);
    document.getElementById('balance').textContent = Utils.formatCurrencyCompact(totals.balance);
    document.getElementById('savings-rate').textContent = `${totals.savingsRate.toFixed(1)}%`;

    // Render charts
    renderExpenseChart(filtered, categories);
    renderIncomeExpenseChart(filtered);
    renderRecentTransactions(filtered, categories);
  }

  function hideSkeletons() {
    // Small delay for smooth transition (min 200ms visible)
    setTimeout(() => {
      document.getElementById('combined-stats-skeleton')?.style.setProperty('display', 'none', 'important');
      document.getElementById('combined-stats')?.style.removeProperty('display');
      document.getElementById('expense-chart-container-skeleton')?.style.setProperty('display', 'none', 'important');
      document.getElementById('expense-chart-container')?.style.removeProperty('display');
      document.getElementById('income-expense-chart-container-skeleton')?.style.setProperty('display', 'none', 'important');
      document.getElementById('income-expense-chart-container')?.style.removeProperty('display');
      document.getElementById('recent-transactions-skeleton')?.style.setProperty('display', 'none', 'important');
      document.getElementById('recent-transactions')?.style.removeProperty('display');
    }, 200);
  }

  // Period selector change handler
  if (periodSelect) {
    periodSelect.addEventListener('change', (e) => {
      currentPeriod = e.target.value;
      renderDashboard();
    });
  }

  function renderExpenseChart(transactions, categories) {
    const expenseTransactions = transactions.filter(t => t.type === 'expense');
    const grouped = Utils.groupByCategory(expenseTransactions, categories.expense);

    const labels = grouped.map(g => g.name);
    const data = grouped.map(g => g.total);
    const colors = grouped.map(g => g.color);

    if (expenseChartInstance) {
      expenseChartInstance.destroy();
    }

    const fontDisplay = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim();
    const fontUI = getComputedStyle(document.documentElement).getPropertyValue('--font-ui').trim();
    const rule = getComputedStyle(document.documentElement).getPropertyValue('--rule').trim();
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    const text = getComputedStyle(document.documentElement).getPropertyValue('--text').trim();
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim();

    expenseChartInstance = new Chart(expenseChart, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 0,
          spacing: 2,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        backgroundColor: 'transparent',
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: paper,
            titleColor: text,
            bodyColor: muted,
            borderColor: rule,
            borderWidth: 1,
            padding: 12,
            titleFont: { family: fontUI, size: 12 },
            bodyFont: { family: fontUI, size: 11 },
            callbacks: {
              label: (context) => {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((context.raw / total) * 100).toFixed(1);
                return `${context.label}: ${Utils.formatCurrencyCompact(context.raw)} (${percentage}%)`;
              }
            }
          }
        },
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        }
      },
      plugins: [{
        id: 'centerText',
        afterDraw: (chart) => {
          const { width, height, ctx } = chart;
          const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
          ctx.save();
          ctx.font = `600 ${Math.min(width, height) * 0.12}px ${fontDisplay}`;
          ctx.fillStyle = text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(Utils.formatCurrencyCompact(total), width / 2, height / 2 - 5);
          ctx.font = `400 ${Math.min(width, height) * 0.05}px ${fontUI}`;
          ctx.fillStyle = muted;
          ctx.fillText('TOTAL EXPENSES', width / 2, height / 2 + Math.min(width, height) * 0.1);
          ctx.restore();
        }
      }]
    });
  }

  function renderIncomeExpenseChart(transactions) {
    // Get last 7 days
    const labels = [];
    const incomeData = [];
    const expenseData = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      labels.push(date.toLocaleDateString('en-PH', { weekday: 'short' }));

      const dayTransactions = transactions.filter(t => t.date === dateStr);
      const income = dayTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expenses = dayTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      incomeData.push(income);
      expenseData.push(expenses);
    }

    if (incomeExpenseChartInstance) {
      incomeExpenseChartInstance.destroy();
    }

    const fontDisplay = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim();
    const fontUI = getComputedStyle(document.documentElement).getPropertyValue('--font-ui').trim();
    const rule = getComputedStyle(document.documentElement).getPropertyValue('--rule').trim();
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    const text = getComputedStyle(document.documentElement).getPropertyValue('--text').trim();
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim();
    const gain = getComputedStyle(document.documentElement).getPropertyValue('--gain').trim();
    const gainSoft = getComputedStyle(document.documentElement).getPropertyValue('--gain-soft').trim();
    const loss = getComputedStyle(document.documentElement).getPropertyValue('--loss').trim();
    const lossSoft = getComputedStyle(document.documentElement).getPropertyValue('--loss-soft').trim();

    incomeExpenseChartInstance = new Chart(incomeExpenseChart, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Income',
            data: incomeData,
            backgroundColor: gainSoft,
            borderColor: gain,
            borderWidth: 2,
            borderRadius: 4,
            borderSkipped: false
          },
          {
            label: 'Expenses',
            data: expenseData,
            backgroundColor: lossSoft,
            borderColor: loss,
            borderWidth: 2,
            borderRadius: 4,
            borderSkipped: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        backgroundColor: 'transparent',
        plugins: {
          legend: {
            labels: {
              color: muted,
              font: { size: 12, family: fontUI },
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 16
            }
          },
          tooltip: {
            backgroundColor: paper,
            titleColor: text,
            bodyColor: muted,
            borderColor: rule,
            borderWidth: 1,
            padding: 12,
            titleFont: { family: fontUI, size: 12 },
            bodyFont: { family: fontUI, size: 11 },
            callbacks: {
              label: (context) => {
                return `${context.dataset.label}: ${Utils.formatCurrencyCompact(context.raw)}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: muted, font: { size: 11, family: fontUI } }
          },
          y: {
            grid: { color: rule },
            ticks: { color: muted, font: { size: 11, family: fontUI },
              callback: (value) => Utils.formatCurrencyCompact(value) }
          }
        },
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        }
      }
    });
  }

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

    detailsModalOverlay.classList.add('active');
    detailsModal.classList.add('active');
    Utils.initLucide();
  }

  function closeDetailsModal() {
    detailsModalOverlay.classList.remove('active');
    detailsModal.classList.remove('active');
  }

  function renderRecentTransactions(transactions, categories) {
    // Sort by date descending (most recent first) then take top 4
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
    const recent = sorted.slice(0, 4);

    if (recent.length === 0) {
      recentTransactions.innerHTML = '<p class="empty-state">No transactions yet</p>';
      return;
    }

    recentTransactions.innerHTML = recent.map(t => {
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
              <span class="transaction-date">${Utils.formatDate(t.date)}</span>
              <span class="transaction-category">${category?.name || 'Unknown'}</span>
            </div>
          </div>
          <div class="transaction-amount ${typeClass}">${sign}${Utils.formatCurrency(t.amount)}</div>
        </div>
      `;
    }).join('');

    // Add click listener for transaction items to show details
    recentTransactions.querySelectorAll('.transaction-item').forEach(item => {
      item.addEventListener('click', (e) => {
        showDetails(item.dataset.id);
      });
    });

    // Initialize Lucide icons for dynamically added content
    Utils.initLucide();
  }

  // Initial render
  renderDashboard();
  Skeleton.hideSection('#combined-stats-skeleton', () => {}, '#combined-stats');
  Skeleton.hideSection('#expense-chart-container-skeleton', () => {}, '#expense-chart-container');
  Skeleton.hideSection('#income-expense-chart-container-skeleton', () => {}, '#income-expense-chart-container');
  Skeleton.hideSection('#recent-transactions-skeleton', () => {
    Skeleton.unregisterSection();
  }, '#recent-transactions');

  // Listen for storage changes
  window.addEventListener('storage', renderDashboard);

  // Also listen for custom events from other pages
  window.addEventListener('lago-data-changed', renderDashboard);

  // Close details modal
  document.getElementById('details-modal-close')?.addEventListener('click', closeDetailsModal);
  document.getElementById('details-close-btn')?.addEventListener('click', closeDetailsModal);
  detailsModalOverlay?.addEventListener('click', closeDetailsModal);
});