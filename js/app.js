import { Skeleton } from './utils/skeleton.js';

document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide icons for static HTML elements (menu button, modal close buttons, etc.)
  Utils.initLucide();

  // Load and apply settings from previous page navigation
  const settings = Storage.getSettings();
  if (settings) {
    if (settings.theme) {
      if (settings.theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
      } else {
        document.documentElement.setAttribute('data-theme', settings.theme);
      }
    }
    if (settings.currency) {
      Utils.setCurrency(settings.currency);
    }
  }

  // Initialize sidebar (now inline in HTML, no fetch needed)
  initSidebar();

  // Load bottom navigation component (mobile only)
  const isInPagesDir = window.location.pathname.includes("/pages/");
  const componentsPath = isInPagesDir ? "../components/" : "components/";

  const bottomNavContainer = document.createElement("div");
  bottomNavContainer.id = "bottom-nav-container";
  document.body.appendChild(bottomNavContainer);

  fetch(componentsPath + "bottom-nav.txt")
    .then((response) => response.text())
    .then((html) => {
      bottomNavContainer.innerHTML = html;

      // Set active bottom nav item
      setActiveBottomNav();

      // Initialize More menu toggle
      initBottomNavMore();

      // Initialize Lucide icons for bottom nav
      Utils.initLucide();

      // Hide skeleton loaders on index page
      Skeleton.hideAll();
    });
});

function initSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  const menuBtn = document.getElementById("menu-btn");
  const sidebarToggle = document.getElementById("sidebar-toggle");

  if (!sidebar || !overlay || !menuBtn) return;

  function openSidebar() {
    sidebar.classList.add("active");
    overlay.classList.add("active");
  }

  function closeSidebar() {
    sidebar.classList.remove("active");
    overlay.classList.remove("active");
  }

  menuBtn.addEventListener("click", openSidebar);
  overlay.addEventListener("click", closeSidebar);

  // Close sidebar when clicking a nav link on mobile
  // On tablet: keep sidebar state (open stays open, closed stays closed)
  sidebar.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth < 768) {
        closeSidebar();
      }
      // Tablet: do nothing - preserve expanded/collapsed state
    });
  });

  // Tablet sidebar toggle
  if (sidebarToggle) {
    // Restore sidebar state from localStorage on tablet
    const isTabletInit = window.innerWidth >= 768 && window.innerWidth <= 1024;
    if (isTabletInit) {
      const savedExpanded = localStorage.getItem("lago_sidebar_expanded") === "true";
      sidebar.classList.toggle("expanded", savedExpanded);
      document.body.classList.toggle("sidebar-expanded", savedExpanded);
      sidebarToggle.setAttribute("aria-label", savedExpanded ? "Collapse sidebar" : "Expand sidebar");
      sidebarToggle.setAttribute("title", savedExpanded ? "Collapse sidebar" : "Expand sidebar");
    }

    sidebarToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isTablet = window.innerWidth >= 768 && window.innerWidth <= 1024;
      if (isTablet) {
        const expanded = sidebar.classList.toggle("expanded");
        document.body.classList.toggle("sidebar-expanded", expanded);
        sidebarToggle.setAttribute("aria-label", expanded ? "Collapse sidebar" : "Expand sidebar");
        sidebarToggle.setAttribute("title", expanded ? "Collapse sidebar" : "Expand sidebar");
        localStorage.setItem("lago_sidebar_expanded", expanded);
        // CSS handles icon rotation via transform
      }
    });
  }

  // Handle resize - manage sidebar state across breakpoints
  function handleResize() {
    const width = window.innerWidth;
    if (width < 768) {
      // Mobile: sidebar is drawer, close if open
      closeSidebar();
      sidebar.classList.remove("collapsed");
      sidebar.classList.remove("expanded");
      document.body.classList.remove("sidebar-expanded");
    } else if (width >= 768 && width <= 1024) {
      // Tablet: collapsed sidebar (icons only) - CSS handles via :not(.expanded)
      sidebar.classList.remove("active");
      overlay.classList.remove("active");
    } else {
      // Desktop: full sidebar
      sidebar.classList.remove("collapsed");
      sidebar.classList.remove("expanded");
      document.body.classList.remove("sidebar-expanded");
      closeSidebar();
    }
  }

  window.addEventListener("resize", handleResize);
  // Initial check
  handleResize();

  // Set active nav link based on current page
  setActiveNavLink();

  // Initialize Lucide icons for sidebar
  Utils.initLucide();
}

function setActiveNavLink() {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const navLinks = sidebar.querySelectorAll(".sidebar-nav a");

  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    const hrefPage = href.split("/").pop();
    if (
      hrefPage === currentPage ||
      (currentPage === "index.html" && hrefPage === "dashboard.html")
    ) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
}

function setActiveBottomNav() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const navItems = document.querySelectorAll(".bottom-nav-item[data-page]");
  const moreItems = document.querySelectorAll(".bottom-nav-more-item[data-page]");

  navItems.forEach((item) => {
    const page = item.getAttribute("data-page");
    if (
      page === currentPage ||
      (currentPage === "index.html" && page === "dashboard")
    ) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  moreItems.forEach((item) => {
    const page = item.getAttribute("data-page");
    if (page === currentPage) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
}

function initBottomNavMore() {
  const moreBtn = document.getElementById("bottom-nav-more-btn");
  const moreMenu = document.getElementById("bottom-nav-more-menu");
  const overlay = document.getElementById("bottom-nav-overlay");

  if (!moreBtn || !moreMenu || !overlay) return;

  function openMoreMenu() {
    moreMenu.classList.add("active");
    overlay.classList.add("active");
    moreBtn.setAttribute("aria-expanded", "true");
    document.dispatchEvent(new CustomEvent("lago-more-menu-open"));
  }

  function closeMoreMenu() {
    moreMenu.classList.remove("active");
    overlay.classList.remove("active");
    moreBtn.setAttribute("aria-expanded", "false");
    document.dispatchEvent(new CustomEvent("lago-more-menu-close"));
  }

  moreBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (moreMenu.classList.contains("active")) {
      closeMoreMenu();
    } else {
      openMoreMenu();
    }
  });

  overlay.addEventListener("click", closeMoreMenu);

  moreMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMoreMenu);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && moreMenu.classList.contains("active")) {
      closeMoreMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 48 * 16) {
      closeMoreMenu();
    }
  });
}

// Listen for storage events (cross-tab updates)
window.addEventListener('storage', (e) => {
  if (e.key === 'lago_settings' && e.newValue) {
    const settings = JSON.parse(e.newValue);
    if (settings.theme) {
      if (settings.theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
      } else {
        document.documentElement.setAttribute('data-theme', settings.theme);
      }
    }
    if (settings.currency) {
      Utils.setCurrency(settings.currency);
    }
  }
});
