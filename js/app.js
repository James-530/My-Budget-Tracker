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

  // Determine correct path to components based on current page location
  const isInPagesDir = window.location.pathname.includes("/pages/");
  const componentsPath = isInPagesDir ? "../components/" : "components/";

  // Load sidebar component (desktop only)
  const sidebarContainer = document.getElementById("sidebar-container");
  if (sidebarContainer) {
    fetch(componentsPath + "sidebar.txt")
      .then((response) => response.text())
      .then((html) => {
        sidebarContainer.innerHTML = html;

        const sidebar = document.getElementById("sidebar");
        const overlay = document.getElementById("sidebar-overlay");
        const menuBtn = document.getElementById("menu-btn");

        function openSidebar() {
          sidebar.classList.add("active");
          overlay.classList.add("active");
        }

        function closeSidebar() {
          sidebar.classList.remove("active");
          overlay.classList.remove("active");
        }

        if (menuBtn && sidebar && overlay) {
          menuBtn.addEventListener("click", openSidebar);
          overlay.addEventListener("click", closeSidebar);

          // Close sidebar when clicking a nav link on mobile
          sidebar.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
              if (window.innerWidth < 768) {
                closeSidebar();
              }
            });
          });

          // Handle resize - close sidebar if window becomes desktop size
          window.addEventListener("resize", () => {
            if (window.innerWidth >= 768) {
              closeSidebar();
            }
          });

          // Set active nav link based on current page
          setActiveNavLink();

          // Initialize Lucide icons for sidebar
          Utils.initLucide();
        }
      });
  }

  // Load bottom navigation component (mobile only)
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
    });
});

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
  }

  function closeMoreMenu() {
    moreMenu.classList.remove("active");
    overlay.classList.remove("active");
    moreBtn.setAttribute("aria-expanded", "false");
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

  // Close on escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && moreMenu.classList.contains("active")) {
      closeMoreMenu();
    }
  });

  // Close on resize to desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > 48 * 16) { // 48rem = 768px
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
