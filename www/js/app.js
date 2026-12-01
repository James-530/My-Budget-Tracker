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

  const menuBtn = document.getElementById("menu-btn");
  const sidebarContainer = document.getElementById("sidebar-container");

  // Determine correct path to components based on current page location
  const isInPagesDir = window.location.pathname.includes("/pages/");
  const componentsPath = isInPagesDir
    ? "../components/sidebar.txt"
    : "components/sidebar.txt";

  // Load sidebar component
  fetch(componentsPath)
    .then((response) => response.text())
    .then((html) => {
      sidebarContainer.innerHTML = html;

      const sidebar = document.getElementById("sidebar");
      const overlay = document.getElementById("sidebar-overlay");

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
