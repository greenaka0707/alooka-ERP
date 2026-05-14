import html from "./sidebar.html?raw";

import "./sidebar.css";

export function renderSidebar() {
  return html;
}

export function initSidebar() {
  const collapseHeaders = document.querySelectorAll(".sidebar-collapse-header");

  collapseHeaders.forEach((header) => {
    header.addEventListener("click", () => {
      const parent = header.closest(".sidebar-collapse");

      parent.classList.toggle("active");
    });
  });
}
