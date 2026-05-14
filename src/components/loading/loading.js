import "./loading.css";

const SPINNER_DELAY = 120;
let loadingTimer = null;

function getPageContent() {
  return document.querySelector(".page-content");
}

export function showLoading() {
  const pageContent = getPageContent();

  if (!pageContent) return;

  clearTimeout(loadingTimer);

  loadingTimer = window.setTimeout(() => {
    pageContent.classList.add("has-loader");
  }, SPINNER_DELAY);
}

export function hideLoading() {
  const pageContent = getPageContent();

  clearTimeout(loadingTimer);

  if (!pageContent) return;

  pageContent.classList.remove("has-loader");
}
