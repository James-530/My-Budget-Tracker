// Settings page functionality
import { Skeleton } from './utils/skeleton.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check if we're on settings page
  if (!document.getElementById('theme-select')) return;

  const themeSelect = document.getElementById('theme-select');
  const currencySelect = document.getElementById('currency-select');
  const exportBtn = document.getElementById('export-btn');
  const exportCsvBtn = document.getElementById('export-csv-btn');
  const exportPdfBtn = document.getElementById('export-pdf-btn');
  const exportPeriodSelect = document.getElementById('export-period-select');
  const pdfStartDate = document.getElementById('pdf-start-date');
  const pdfEndDate = document.getElementById('pdf-end-date');
  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  const clearDataBtn = document.getElementById('clear-data-btn');

  function loadSettings() {
    const settings = Storage.getSettings();
    themeSelect.value = settings.theme || 'dark';
    currencySelect.value = settings.currency || 'PHP';
    applyTheme(settings.theme || 'dark');
  }

  function applyTheme(theme) {
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  function saveSettings() {
    const settings = {
      theme: themeSelect.value,
      currency: currencySelect.value
    };

    const validation = Utils.validateSettings(settings);
    if (!validation.valid) {
      Utils.showNotification(validation.errors.join(', '), 'error');
      return;
    }

    Storage.saveSettings(settings);
    applyTheme(settings.theme);
    Utils.setCurrency(settings.currency);
    Utils.showNotification('Settings saved', 'success');
  }

  // Check if running in Capacitor environment (Android APK)
  function isCapacitorAndroid() {
    return window.Capacitor?.isNativePlatform?.() ?? false;
  }

  // Write file to app cache via Capacitor, then open the Android share sheet
  async function shareViaCapacitor(fileName, base64Data) {
    const { Filesystem, Share } = window.Capacitor.Plugins;
    const result = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: 'Cache'
    });
    await Share.share({
      title: 'LAGO Export',
      url: result.uri,
      dialogTitle: 'Share LAGO export'
    });
  }

  // Unicode-safe base64 (plain btoa fails on characters outside Latin-1)
  function toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  // User closed the share sheet (Capacitor rejects "Share canceled", Web Share throws AbortError)
  function isShareCancel(error) {
    return error?.message?.includes('canceled') || error?.name === 'AbortError';
  }

  async function exportData() {
    const data = Storage.exportData();
    const jsonString = JSON.stringify(data, null, 2);
    const fileName = `LAGO-backup.json`;

    if (isCapacitorAndroid()) {
      try {
        await shareViaCapacitor(fileName, toBase64(jsonString));
        Utils.showNotification('Data exported successfully', 'success');
        return;
      } catch (error) {
        // Handle cancellation gracefully - user may have closed share sheet
        if (isShareCancel(error)) {
          Utils.showNotification('Share cancelled', 'error');
          return;
        }
        console.error('Capacitor export failed:', error);
        // Fall through to browser fallback on other errors
      }
    }

    // Try native share on mobile browsers with Web Share API support
    const isMobileShareSupported = navigator.canShare &&
      typeof navigator.files !== 'undefined' &&
      navigator.canShare({ files: [] });

    if (isMobileShareSupported) {
      try {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const file = new File([blob], fileName, { type: 'application/json' });

        await navigator.share({
          title: 'LAGO Backup',
          text: 'Your LAGO budget backup file',
          files: [file]
        });
        Utils.showNotification('Data exported successfully', 'success');
        return;
      } catch (shareError) {
        console.log('Share failed, falling back to download:', shareError.name, shareError.message);
      }
    }

    // Fallback: Desktop download via anchor click (also used on mobile if share fails)
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    Utils.showNotification('Data exported successfully', 'success');
  }

  async function exportTransactionsCSV() {
    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();

    // Build category map for looking up category names
    const categoryMap = {};
    if (categories.income) {
      categories.income.forEach(c => categoryMap[c.id] = c.name);
    }
    if (categories.expense) {
      categories.expense.forEach(c => categoryMap[c.id] = c.name);
    }

    // CSV headers
    const headers = ['Transaction ID', 'Date', 'Type', 'Category', 'Description', 'Amount'];

    // Build CSV rows
    const rows = [headers];
    transactions.forEach(t => {
      const categoryName = categoryMap[t.categoryId] || 'Unknown';
      const typeLabel = t.type === 'income' ? 'Income' : 'Expense';
      rows.push([
        t.id,
        t.date,
        typeLabel,
        categoryName,
        t.description,
        t.amount
      ]);
    });

    // Build CSV content with proper escaping
    const csvContent = rows.map(row =>
      row.map(field => Utils.escapeCsvField(field)).join(',')
    ).join('\n');

    // On Android APK: write to cache and open share sheet
    const csvFileName = `lago-transactions-${Utils.getToday()}.csv`;
    if (isCapacitorAndroid()) {
      try {
        await shareViaCapacitor(csvFileName, toBase64(csvContent));
        Utils.showNotification('Transactions exported successfully', 'success');
        return;
      } catch (error) {
        if (isShareCancel(error)) {
          Utils.showNotification('Share cancelled', 'error');
          return;
        }
        console.error('Capacitor CSV export failed:', error);
        // Fall through to browser fallback
      }
    }

    // Create and download the CSV file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = csvFileName;
    a.click();
    URL.revokeObjectURL(url);
    Utils.showNotification('Transactions exported successfully', 'success');
  }

  function importData() {
    importFile.click();
  }

  async function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        const validation = await Storage.validateImportData(data, {
          checkDuplicates: true,
          currentData: Storage.exportData()
        });

        if (!validation.valid) {
          const errorDetails = validation.errors.join(', ');
          Utils.showNotification(`Invalid backup file: ${errorDetails}`, 'error');
          event.target.value = '';
          return;
        }

        // Show conflict summary if there are duplicates
        if (validation.conflicts && validation.conflicts.length > 0) {
          const conflictSummary = validation.conflicts.map(c =>
            `${c.type}: ${c.count} duplicate ID(s)`
          ).join('; ');
          if (!confirm(`Found duplicate IDs in backup:\n${conflictSummary}\n\nExisting data will be replaced. Continue?`)) {
            event.target.value = '';
            return;
          }
        }

        const confirmed = confirm('Importing will replace your current transactions, budgets, categories, and settings. A backup will be created. Continue?');
        if (!confirmed) {
          event.target.value = '';
          return;
        }

        // Create backup before restore
        Storage.createBackup();

        if (await Storage.importData(data)) {
          Utils.showNotification('Data imported successfully', 'success');
          window.dispatchEvent(new CustomEvent('lago-data-changed'));
          loadSettings(); // Reload settings in case they changed
        } else {
          Utils.showNotification('Import failed', 'error');
        }
      } catch (err) {
        console.error('Import error:', err);
        Utils.showNotification('Invalid file format', 'error');
      }
      // Reset file input
      event.target.value = '';
    };
    reader.readAsText(file);
  }

  function clearAllData() {
    if (confirm('Are you sure you want to delete ALL data? This cannot be undone.')) {
      if (confirm('This will permanently delete all transactions, budgets, categories, and settings. Continue?')) {
        Storage.clearAllData();
        Utils.showNotification('All data cleared', 'error');
        window.dispatchEvent(new CustomEvent('lago-data-changed'));
        loadSettings();
      }
    }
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

  function getPDFDateRange() {
    const period = exportPeriodSelect.value;
    const today = Utils.getToday();

    switch (period) {
      case 'month':
        return { start: Utils.getMonthStart(), end: Utils.getMonthEnd() };
      case 'year':
        return { start: Utils.getYearStart(), end: Utils.getYearEnd() };
      case 'custom':
        return {
          start: pdfStartDate.value || Utils.getMonthStart(),
          end: pdfEndDate.value || today || Utils.getToday()
        };
      default:
        return { start: Utils.getMonthStart(), end: Utils.getMonthEnd() };
    }
  }

  function formatPeriodLabel(dateRange) {
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);

    if (dateRange.start === dateRange.end) {
      return Utils.formatDate(dateRange.start);
    }

    const startYear = start.getFullYear();
    const endYear = end.getFullYear();

    if (startYear === endYear) {
      const startMonth = start.getMonth();
      const endMonth = end.getMonth();
      if (startMonth === endMonth) {
        return Utils.formatDate(dateRange.start);
      }
      return `${start.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' })} - ${end.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' })}`;
    }

    return `${Utils.formatDate(dateRange.start)} - ${Utils.formatDate(dateRange.end)}`;
  }

  async function exportPDF() {
    const dateRange = getPDFDateRange();
    const periodLabel = formatPeriodLabel(dateRange);
    const currency = Utils.currentCurrency || 'PHP';

    const transactions = Storage.getTransactions();
    const categories = Storage.getCategories();

    const filtered = Utils.filterByDateRange(transactions, dateRange.start, dateRange.end);
    const totals = Utils.calculateTotals(filtered);

    // Use jsPDF from window object (loaded via CDN)
    const jsPDFClass = window.jspdf?.jsPDF || jsPDF;
    if (!jsPDFClass) {
      Utils.showNotification('PDF library not loaded. Please refresh the page.', 'error');
      return;
    }

    // Use mm units - A4 is 210 x 297mm
    const doc = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);

    // LAGO Dark Theme Colors
    const colors = {
      bg: '#0B1120',
      surface: '#111827',
      border: '#1F2937',
      accent: '#FBBF24',
      textPrimary: '#F9FAFB',
      textSecondary: '#9CA3AF',
      success: '#22C55E',
      danger: '#EF4444',
      successBg: 'rgba(34, 197, 94, 0.1)',
      dangerBg: 'rgba(239, 68, 68, 0.1)'
    };

    let currentY = margin;

    // Helper: Draw page background
    const drawPageBackground = (pdfDoc) => {
      pdfDoc.setFillColor(colors.bg);
      pdfDoc.rect(0, 0, pageWidth, pageHeight, 'F');
    };

    // Helper: Check for page break
    const checkPageBreak = (neededHeight) => {
      if (currentY + neededHeight > pageHeight - margin) {
        doc.addPage();
        drawPageBackground(doc);
        currentY = margin;
        return true;
      }
      return false;
    };

    // Initial background
    drawPageBackground(doc);

    // Helper: Format currency for PDF compatibility
    const formatPDFCurrency = (amount, curr) => {
      const formatted = Utils.formatCurrency(amount, curr);
      // Replace the Peso sign (₱) with 'P' for PDF compatibility
      return formatted.replace('₱', 'P');
    };

    // Header
    doc.setFontSize(22);
    doc.setTextColor(colors.accent);
    doc.setFont('standard', { bold: true });
    doc.text('LAGO', margin, currentY + 5);

    doc.setFontSize(10);
    doc.setTextColor(colors.textSecondary);
    doc.setFont('standard', { bold: false });
    doc.text('Financial Report', margin, currentY + 12);

    doc.setFontSize(8);
    doc.text(`Period: ${periodLabel}`, margin, currentY + 18);
    doc.text(`Generated: ${Utils.formatDate(Utils.getToday())}`, margin, currentY + 22);
    doc.text(`Currency: ${currency}`, margin, currentY + 26);

    currentY += 35;

    // Summary Cards (Side by side)
    const cardWidth = (contentWidth - 5) / 2;
    const cardHeight = 25;

    // Income Card
    doc.setFillColor(colors.surface);
    doc.setDrawColor(colors.border);
    doc.roundedRect(margin, currentY, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setTextColor(colors.textSecondary);
    doc.text('TOTAL INCOME', margin + 5, currentY + 8);

    doc.setFontSize(14);
    doc.setTextColor(colors.success);
    doc.setFont('standard', { bold: true });
    doc.text(formatPDFCurrency(totals.income, currency), margin + 5, currentY + 18);

    // Expense Card
    doc.setFillColor(colors.surface);
    doc.roundedRect(margin + cardWidth + 5, currentY, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setTextColor(colors.textSecondary);
    doc.setFont('standard', { bold: false });
    doc.text('TOTAL EXPENSES', margin + cardWidth + 10, currentY + 8);

    doc.setFontSize(14);
    doc.setTextColor(colors.danger);
    doc.setFont('standard', { bold: true });
    doc.text(formatPDFCurrency(totals.expenses, currency), margin + cardWidth + 10, currentY + 18);

    currentY += cardHeight + 5;

    // Net Balance Card
    const balanceColor = totals.balance >= 0 ? colors.success : colors.danger;
    doc.setFillColor(colors.surface);
    doc.roundedRect(margin, currentY, contentWidth, 20, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setTextColor(colors.textSecondary);
    doc.setFont('standard', { bold: false });
    doc.text('NET BALANCE', margin + 5, currentY + 8);

    doc.setFontSize(14);
    doc.setTextColor(balanceColor);
    doc.setFont('standard', { bold: true });
    doc.text(formatPDFCurrency(totals.balance, currency), margin + 5, currentY + 15);

    currentY += 30;

    // Section: Expense Breakdown
    const expenseTransactions = filtered.filter(t => t.type === 'expense');
    const expenseGroups = (categories.expense || []).length > 0
      ? Utils.groupByCategory(expenseTransactions, categories.expense)
      : [];

    if (expenseGroups.length > 0) {
      checkPageBreak(40);
      doc.setFontSize(12);
      doc.setTextColor(colors.accent);
      doc.setFont('standard', { bold: true });
      doc.text('Expense Breakdown by Category', margin, currentY);
      currentY += 10;

      expenseGroups.sort((a, b) => b.total - a.total);
      const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);

      // Table Header
      doc.setFillColor(colors.surface);
      doc.rect(margin, currentY, contentWidth, 8, 'F');
      doc.setFontSize(8);
      doc.setTextColor(colors.textSecondary);
      doc.text('Category', margin + 5, currentY + 5);
      doc.text('Amount', margin + contentWidth - 45, currentY + 5);
      doc.text('Percentage', margin + contentWidth - 15, currentY + 5, { align: 'right' });
      currentY += 8;

      expenseGroups.forEach((group) => {
        checkPageBreak(8);
        const percentage = totalExpenses > 0 ? ((group.total / totalExpenses) * 100).toFixed(1) : '0.0';

        doc.setFontSize(9);
        doc.setTextColor(colors.textPrimary);
        doc.setFont('standard', { bold: false });
        doc.text(group.name, margin + 5, currentY + 5);
        doc.text(formatPDFCurrency(group.total, currency), margin + contentWidth - 45, currentY + 5);
        doc.text(`${percentage}%`, margin + contentWidth - 5, currentY + 5, { align: 'right' });

        doc.setDrawColor(colors.border);
        doc.line(margin, currentY + 8, margin + contentWidth, currentY + 8);
        currentY += 8;
      });
      currentY += 10;
    }

    // Section: Transaction Summary
    if (filtered.length > 0) {
      checkPageBreak(30);
      doc.setFontSize(12);
      doc.setTextColor(colors.accent);
      doc.setFont('standard', { bold: true });
      doc.text('Transaction Summary', margin, currentY);
      currentY += 10;

      // Table Header
      doc.setFillColor(colors.surface);
      doc.rect(margin, currentY, contentWidth, 8, 'F');
      doc.setFontSize(8);
      doc.setTextColor(colors.textSecondary);
      doc.text('Date', margin + 5, currentY + 5);
      doc.text('Category', margin + 25, currentY + 5);
      doc.text('Description', margin + 55, currentY + 5);
      doc.text('Amount', margin + contentWidth - 5, currentY + 5, { align: 'right' });
      currentY += 8;

      filtered.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach((tx) => {
        const categoryName = categories.income.find(c => c.id === tx.categoryId)?.name ||
                            categories.expense.find(c => c.id === tx.categoryId)?.name || 'Other';

        const description = tx.description || '-';
        const wrappedDesc = doc.splitTextToSize(description, contentWidth - 100);
        const rowHeight = (wrappedDesc.length * 5) + 3;

        checkPageBreak(rowHeight);

        doc.setFontSize(8);
        doc.setTextColor(colors.textPrimary);
        doc.setFont('standard', { bold: false });
        doc.text(Utils.formatDate(tx.date), margin + 5, currentY + 5);
        doc.text(categoryName, margin + 25, currentY + 5);
        doc.text(wrappedDesc, margin + 55, currentY + 5);

        doc.setTextColor(tx.type === 'income' ? colors.success : colors.danger);
        doc.text(formatPDFCurrency(tx.amount, currency), margin + contentWidth - 5, currentY + 5, { align: 'right' });

        doc.setDrawColor(colors.border);
        doc.line(margin, currentY + rowHeight, margin + contentWidth, currentY + rowHeight);
        currentY += rowHeight;
      });
    }

    // Footer
    const addFooter = (pdfDoc) => {
      const pageCount = pdfDoc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        pdfDoc.setPage(i);
        pdfDoc.setFontSize(8);
        pdfDoc.setTextColor(colors.textSecondary);
        pdfDoc.text(`LAGO Financial Report | Generated with LAGO`, margin, pageHeight - 10);
        pdfDoc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
      }
    };

    addFooter(doc);

    // Save PDF
    const periodStr = exportPeriodSelect.value === 'custom'
      ? `${pdfStartDate.value}_to_${pdfEndDate.value}`
      : exportPeriodSelect.value;
    const filename = `lago-report-${periodStr}-${Utils.getToday()}.pdf`;

    // On Android APK: jsPDF produces raw bytes, convert to base64 and share
    if (isCapacitorAndroid()) {
      try {
        const raw = doc.output('datauristring');
        await shareViaCapacitor(filename, raw.split(',')[1]);
        Utils.showNotification('PDF report exported successfully', 'success');
        return;
      } catch (error) {
        if (isShareCancel(error)) {
          Utils.showNotification('Share cancelled', 'error');
          return;
        }
        console.error('Capacitor PDF export failed:', error);
        // Fall through to browser fallback
      }
    }

    doc.save(filename);
    Utils.showNotification('PDF report exported successfully', 'success');
  }

  // Event listeners
  themeSelect.addEventListener('change', saveSettings);
  currencySelect.addEventListener('change', saveSettings);
  exportBtn.addEventListener('click', exportData);
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', exportTransactionsCSV);
  }
  if (exportPdfBtn) {
    exportPdfBtn.addEventListener('click', exportPDF);
  }
  if (exportPeriodSelect && pdfStartDate && pdfEndDate) {
    exportPeriodSelect.addEventListener('change', () => {
      const isCustom = exportPeriodSelect.value === 'custom';
      pdfStartDate.hidden = !isCustom;
      pdfEndDate.hidden = !isCustom;
    });
  }
  importBtn.addEventListener('click', importData);
  importFile.addEventListener('change', handleImport);
  clearDataBtn.addEventListener('click', clearAllData);

  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    const settings = Storage.getSettings();
    if (settings.theme === 'system') {
      applyTheme('system');
    }
  });

  // Initial load
  loadSettings();
  Skeleton.registerSection();
  Skeleton.hideSection('#appearance-section-skeleton', () => {}, '#appearance-section');
  Skeleton.hideSection('#data-section-skeleton', () => {}, '#data-section');
  Skeleton.hideSection('#about-section-skeleton', () => {
    Skeleton.unregisterSection();
  }, '#about-section');
  Utils.initLucide();
});