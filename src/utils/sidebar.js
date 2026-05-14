export function setActiveSidebar(path) {
  document.querySelectorAll(".sidebar-link").forEach((el) => {
    el.classList.remove("active");
  });

  const active = document.querySelector(`.sidebar-link[data-route="${path}"]`);

  if (active) {
    active.classList.add("active");
  }
}
