// Skeleton loading utilities
// Shared helpers for skeleton animation patterns

// Track active skeleton sections with a counter
let skeletonActiveCount = 0;

function setSkeletonLoading(loading) {
  if (loading) {
    skeletonActiveCount++;
  } else {
    skeletonActiveCount = Math.max(0, skeletonActiveCount - 1);
  }
  document.documentElement.classList.toggle('skeleton-loading', skeletonActiveCount > 0);
}

// Initialize skeleton loading state - page starts with skeletons visible
document.documentElement.classList.add('skeleton-loading');
skeletonActiveCount = 1;

// Global reveal sequence - each content section reveals after the previous one
let revealIndex = 0;
const REVEAL_STEP = 80; // ms between sections

export const Skeleton = {
  /**
   * Apply stagger delays to list skeleton items
   * @param {string} containerSelector - CSS selector for the container
   * @param {string} itemSelector - CSS selector for skeleton items (default: .skeleton-item)
   */
  stagger(containerSelector, itemSelector = '.skeleton-item') {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    const items = container.querySelectorAll(itemSelector);
    items.forEach((item, i) => {
      item.classList.add(`skeleton-stagger-${Math.min(i + 1, 12)}`);
    });
  },

  /**
   * Register a new skeleton section that is loading
   * Call this once when the page starts loading data
   */
  registerSection() {
    setSkeletonLoading(true);
  },

  /**
   * Unregister a skeleton section when loading is complete
   * Call this once when all sections are done loading
   */
  unregisterSection() {
    setSkeletonLoading(false);
  },

  /**
   * Hide all skeletons with fade (replaces per-page hideSkeletons)
   * @param {string} skeletonSelector - CSS selector for skeleton elements
   * @param {number} delay - Delay in ms before hiding (default: 1000ms to allow shimmer/fade/stagger to complete)
   */
  hideAll(skeletonSelector = '.skeleton, .skeleton-item, .skeleton-chart, .skeleton-line, .chart-skeleton, .skeleton-txn, .skeleton-category-card', delay = 1000) {
    setTimeout(() => {
      const skeletons = document.querySelectorAll(skeletonSelector);
      skeletons.forEach(el => {
        el.style.setProperty('display', 'none', 'important');
      });
    }, delay);
  },

  /**
   * Hide skeletons for a specific section
   * @param {string} sectionSelector - CSS selector for the section
   * @param {Function|number} callbackOrDelay - Callback after hiding, or delay in ms (default: 1000ms)
   * @param {string} contentSelector - Optional CSS selector for content to reveal with animation
   * @param {string} itemSelector - Optional CSS selector for items within content to stagger (default: direct children)
   */
  hideSection(sectionSelector, callbackOrDelay = 1000, contentSelector = null, itemSelector = null) {
    const delay = typeof callbackOrDelay === 'function' ? 1000 : callbackOrDelay;
    const callback = typeof callbackOrDelay === 'function' ? callbackOrDelay : null;
    // Each section gets a later time slot so contents appear top-to-bottom
    const slot = revealIndex++;
    setTimeout(() => {
      const section = document.querySelector(sectionSelector);
      if (!section) return;
      // Include legacy skeleton classes from HTML markup - also check section itself
      const skeletonSelectors = '.skeleton, .skeleton-item, .skeleton-chart, .skeleton-line, .chart-skeleton, .skeleton-txn, .skeleton-category-card';
      const skeletons = section.querySelectorAll(skeletonSelectors);
      skeletons.forEach(el => {
        el.style.setProperty('display', 'none', 'important');
      });
      // Also hide the section itself if it has any skeleton-related class
      const skeletonClasses = ['skeleton', 'skeleton-item', 'skeleton-chart', 'skeleton-line', 'chart-skeleton', 'skeleton-txn', 'skeleton-category-card'];
      if (skeletonClasses.some(cls => section.classList.contains(cls))) {
        section.style.setProperty('display', 'none', 'important');
      }
      // Reveal content, staggering its items so they appear one by one
      if (contentSelector) {
        const content = document.querySelector(contentSelector);
        if (content) {
          content.style.removeProperty('display');
          const items = itemSelector ? content.querySelectorAll(itemSelector) : content.children;
          Array.from(items).forEach((item, i) => {
            item.classList.add('content-reveal');
            item.classList.add(`content-reveal-${Math.min(i + 1, 12)}`);
          });
        }
      }
      if (callback) callback();
    }, delay + slot * REVEAL_STEP);
  }
};