// FAB (Floating Action Button) - Draggable, Mobile-Only
// Initializes draggable FAB that persists position in localStorage

(function () {
  'use strict';

  const FAB_STORAGE_KEY = 'lago_fab'; // one position shared across all pages
  const DRAG_THRESHOLD = 16; // px movement to distinguish drag from tap
  const HEADER_HEIGHT = 4; // rem
  const BOTTOM_NAV_HEIGHT = 4; // rem
  const FAB_SIZE = 3.5; // rem
  const EDGE_PADDING = 1.5; // rem - padding from left/right screen edges
  const VERTICAL_PADDING = 1; // rem - padding from top/bottom screen edges

  // FAB position coordination with notifications
  let fabOriginalPosition = null;
  let isFabAdjusted = false;

  function getFab() {
    // FAB ID matches the header button ID on each page
    return document.querySelector('.fab');
  }

  function getFabContainer(fab) {
    // If FAB is inside a .fab-dropdown container, use that for positioning
    return fab.closest('.fab-dropdown') || fab;
  }

  function parseRem(value) {
    return parseFloat(value) * parseFloat(getComputedStyle(document.documentElement).fontSize);
  }

  function getSafeAreaBottom() {
    const style = getComputedStyle(document.documentElement);
    const envValue = style.getPropertyValue('env(safe-area-inset-bottom)').trim();
    return envValue ? parseFloat(envValue) : 0;
  }

  function clampPosition(fab, left, top) {
    const fabWidth = parseRem(FAB_SIZE);
    const fabHeight = parseRem(FAB_SIZE);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const headerHeightPx = parseRem(HEADER_HEIGHT);
    const bottomNavHeightPx = parseRem(BOTTOM_NAV_HEIGHT);
    const safeAreaBottom = getSafeAreaBottom();
    const edgePaddingPx = parseRem(EDGE_PADDING);
    const verticalPaddingPx = parseRem(VERTICAL_PADDING);

    const minLeft = edgePaddingPx;
    const maxLeft = viewportWidth - fabWidth - edgePaddingPx;
    const minTop = headerHeightPx + verticalPaddingPx;
    const maxTop = viewportHeight - fabHeight - bottomNavHeightPx - safeAreaBottom - verticalPaddingPx;

    return {
      left: Math.max(minLeft, Math.min(maxLeft, left)),
      top: Math.max(minTop, Math.min(maxTop, top))
    };
  }

  function applyPosition(fab, left, top) {
    fab.style.left = left + 'px';
    fab.style.top = top + 'px';
    fab.style.right = 'auto';
    fab.style.bottom = 'auto';
  }

  function savePosition(left, top) {
    localStorage.setItem(FAB_STORAGE_KEY, JSON.stringify({ left, top }));
  }

  function loadPosition() {
    const stored = localStorage.getItem(FAB_STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  // Calculate available space above navbar for notification
  function getAvailableSpaceAboveNavbar() {
    const navbar = document.querySelector('.bottom-nav');
    const navbarHeight = navbar ? navbar.offsetHeight : 0;
    const safeAreaBottom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-bottom)').trim()) || 0;
    return navbarHeight + safeAreaBottom;
  }

  // Check if FAB overlaps with notification
  function checkFabNotificationOverlap(notification) {
    const container = getFabContainer(document.querySelector('.fab'));
    if (!container) return false;

    const fabRect = container.getBoundingClientRect();
    const notificationRect = notification.getBoundingClientRect();

    // Check horizontal overlap (FAB and notification both on right side)
    const fabRight = fabRect.right;
    const fabLeft = fabRect.left;
    const notificationLeft = notificationRect.left;
    const notificationRight = notificationRect.right;

    // Check vertical overlap
    const fabTop = fabRect.top;
    const fabBottom = fabRect.bottom;
    const notificationTop = notificationRect.top;
    const notificationBottom = notificationRect.bottom;

    // Overlap if horizontal ranges intersect AND vertical ranges intersect
    const horizontalOverlap = fabLeft < notificationRight && fabRight > notificationLeft;
    const verticalOverlap = fabTop < notificationBottom && fabBottom > notificationTop;

    return horizontalOverlap && verticalOverlap;
  }

  // Adjust FAB position to avoid notification
  function adjustFabForNotification(notification) {
    const container = getFabContainer(document.querySelector('.fab'));
    if (!container || isFabAdjusted) return;

    // Store original position
    const rect = container.getBoundingClientRect();
    fabOriginalPosition = { left: rect.left, top: rect.top };

    // Check if FAB overlaps with notification
    if (checkFabNotificationOverlap(notification)) {
      const viewportHeight = window.innerHeight;
      const fabWidth = parseRem(FAB_SIZE);
      const fabHeight = parseRem(FAB_SIZE);
      const notificationRect = notification.getBoundingClientRect();

      // Keep horizontal position, move up above notification
      const verticalPaddingPx = parseRem(VERTICAL_PADDING);
      let newTop = notificationRect.top - fabHeight - verticalPaddingPx;

      // Ensure FAB doesn't go above header
      const headerHeightPx = parseRem(HEADER_HEIGHT);
      if (newTop < headerHeightPx + verticalPaddingPx) {
        newTop = headerHeightPx + verticalPaddingPx;
      }

      const clamped = clampPosition(container, rect.left, newTop);

      // Animate FAB to new position
      container.style.transition = 'left 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
      applyPosition(container, clamped.left, clamped.top);
      isFabAdjusted = true;
    }
  }

  // Restore FAB to original position
  function restoreFabPosition() {
    const container = getFabContainer(document.querySelector('.fab'));
    if (!container || !isFabAdjusted || !fabOriginalPosition) return;

    const original = { left: fabOriginalPosition.left, top: fabOriginalPosition.top };
    // Reset state synchronously so a notification shown during the 300ms
    // transition can still trigger a new adjustment
    isFabAdjusted = false;
    fabOriginalPosition = null;

    const clamped = clampPosition(container, original.left, original.top);
    container.style.transition = 'left 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
    applyPosition(container, clamped.left, clamped.top);

    setTimeout(() => {
      container.style.transition = '';
    }, 300);
  }

  function removeOldPageKeys() {
    // Cleanup: older versions saved one position per page
    const path = window.location.pathname;
    const page = path.split('/').pop() || 'index.html';
    localStorage.removeItem('lago_fab_' + page.replace('.html', ''));
  }

  function initFab() {
    const fab = getFab();
    if (!fab) return;

    const container = getFabContainer(fab);
    const isInDropdown = container !== fab;

    // Only initialize on mobile
    if (window.innerWidth > 48 * parseFloat(getComputedStyle(document.documentElement).fontSize)) {
      return;
    }

    removeOldPageKeys();

    // Load saved position or set initial position
    const saved = loadPosition();
    if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
      const clamped = clampPosition(container, saved.left, saved.top);
      applyPosition(container, clamped.left, clamped.top);
    } else {
      // Set initial position: bottom-right above bottom nav
      const initialLeft = window.innerWidth - parseRem(FAB_SIZE) - parseRem(EDGE_PADDING);
      const initialTop = window.innerHeight - parseRem(FAB_SIZE) - parseRem(BOTTOM_NAV_HEIGHT) - getSafeAreaBottom() - parseRem(VERTICAL_PADDING);
      const clamped = clampPosition(container, initialLeft, initialTop);
      applyPosition(container, clamped.left, clamped.top);
    }

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let startLeft = 0;
    let startTop = 0;
    let hasMoved = false;

    function onPointerDown(e) {
      // Only handle primary button / touch
      if (e.button !== 0 && e.pointerType !== 'touch') return;

      isDragging = true;
      hasMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;

      const rect = container.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;

      fab.classList.add('dragging');
      container.setPointerCapture(e.pointerId);

      e.preventDefault();
    }

    function onPointerMove(e) {
      if (!isDragging) return;

      const deltaX = e.clientX - dragStartX;
      const deltaY = e.clientY - dragStartY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      if (distance > DRAG_THRESHOLD) {
        hasMoved = true;
      }

      if (hasMoved) {
        const newLeft = startLeft + deltaX;
        const newTop = startTop + deltaY;
        const clamped = clampPosition(container, newLeft, newTop);
        applyPosition(container, clamped.left, clamped.top);
      }
    }

    function onPointerUp(e) {
      if (!isDragging) return;

      isDragging = false;
      fab.classList.remove('dragging');

      if (hasMoved) {
        const rect = container.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const fabCenterX = rect.left + rect.width / 2;

        // Snap to nearest side (left or right)
        let finalLeft;
        if (fabCenterX < viewportWidth / 2) {
          // Snap to left side
          finalLeft = parseRem(EDGE_PADDING);
        } else {
          // Snap to right side
          finalLeft = viewportWidth - parseRem(FAB_SIZE) - parseRem(EDGE_PADDING);
        }

        // Animate to snapped position with smooth transition
        const clamped = clampPosition(container, finalLeft, rect.top);
        container.style.transition = 'left 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
        applyPosition(container, clamped.left, clamped.top);

        // Save position after animation completes
        setTimeout(() => {
          savePosition(clamped.left, clamped.top);
          container.style.transition = '';
        }, 300);

        // Prevent click from firing after drag
        e.preventDefault();
        e.stopPropagation();
      }
      // If not moved, let the click event fire naturally to open modal/dropdown
    }

    function onPointerCancel(e) {
      if (!isDragging) return;
      isDragging = false;
      fab.classList.remove('dragging');
    }

    function onClick(e) {
      if (hasMoved) {
        e.preventDefault();
        e.stopPropagation();
      }
      // Otherwise let the existing click handler (from page JS) handle opening modal
    }

    // Pointer listeners go on the container: setPointerCapture retargets
    // move/up events to it, so fab-level listeners never fire mid-drag
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerCancel);
    fab.addEventListener('click', onClick, true); // capture phase to intercept before page handler

    // Handle resize - re-clamp position
    window.addEventListener('resize', () => {
      const rect = container.getBoundingClientRect();
      const clamped = clampPosition(container, rect.left, rect.top);
      applyPosition(container, clamped.left, clamped.top);

      // Re-check mobile/desktop visibility
      const isMobile = window.innerWidth <= 48 * parseFloat(getComputedStyle(document.documentElement).fontSize);
      if (isMobile) {
        fab.style.display = 'flex';
      } else {
        fab.style.display = 'none';
      }
    });

    // Listen for notification events to coordinate FAB position
    document.addEventListener('lago-notification-show', (e) => {
      const notification = e.detail?.element;
      if (notification) {
        adjustFabForNotification(notification);
      }
    });

    document.addEventListener('lago-notification-hide', () => {
      restoreFabPosition();
    });
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFab);
  } else {
    initFab();
  }
})();