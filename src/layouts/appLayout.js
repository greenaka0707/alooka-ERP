import { renderNavbar } from "../components/navbar/navbar";

import { renderSidebar, initSidebar } from "../components/sidebar/sidebar";

import "./appLayout.css";

function renderPageLoader() {
  return `
    <div class="page-loader" aria-hidden="true">
      <span class="page-loader__spinner"></span>
    </div>
  `;
}

export function renderAppLayout(content) {
  setTimeout(() => {
    initSidebar();

    initSidebarToggle();
  }, 0);

  return `
    <div class="app-layout" id="appLayout">

      ${renderSidebar()}

      <div class="main-layout">

        ${renderNavbar()}

        <main class="page-content">
          <div class="page-content__inner">
            ${content}
          </div>

          ${renderPageLoader()}
        </main>

      </div>

    </div>
  `;
}

/* =========================
   SIDEBAR TOGGLE
========================= */

function initSidebarToggle() {
  const toggleBtn = document.querySelector("#sidebarToggle");
  const appLayout = document.querySelector("#appLayout");
  const sidebar = document.querySelector(".sidebar");
  const sidebarLinks = document.querySelectorAll(".sidebar-link");

  if (!toggleBtn || !appLayout || !sidebar) return;

  /* =========================
     TOGGLE
  ========================= */

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();

    if (window.innerWidth <= 768) {
      appLayout.classList.toggle("sidebar-open");
      return;
    }

    appLayout.classList.toggle("sidebar-mini");
  });

  /* =========================
     CLOSE ON RESIZE
  ========================= */

  window.addEventListener("resize", () => {
    if (window.innerWidth > 768 && appLayout.classList.contains("sidebar-open")) {
      appLayout.classList.remove("sidebar-open");
    }
  });

  /* =========================
     CLOSE CLICK OUTSIDE
  ========================= */

  document.addEventListener("click", (e) => {
    if (window.innerWidth > 768) return;

    const isClickSidebar = sidebar.contains(e.target);
    const isClickToggle = toggleBtn.contains(e.target);

    if (!isClickSidebar && !isClickToggle) {
      appLayout.classList.remove("sidebar-open");
    }
  });

  /* =========================
     CLOSE AFTER CLICK MENU
  ========================= */

  sidebarLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth <= 768) {
        appLayout.classList.remove("sidebar-open");
      }
    });
  });
}
