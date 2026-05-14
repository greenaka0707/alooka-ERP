import { routes } from "./routes";

import { renderAppLayout } from "../layouts/appLayout";

import { initIcons } from "../utils/initIcons";

import { showLoading, hideLoading } from "../components/loading/loading";

import { setActiveSidebar } from "../utils/sidebar";

/* =========================
   STATE
========================= */

let isNavigating = false;

const PAGE_TRANSITION_TIMEOUT = 250;

function forceNextFrame() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

function waitForTransitionEnd(element, timeout = PAGE_TRANSITION_TIMEOUT) {
  return new Promise((resolve) => {
    let didResolve = false;

    const cleanup = () => {
      if (didResolve) return;
      didResolve = true;
      element.removeEventListener("transitionend", onTransitionEnd);
      clearTimeout(timer);
      resolve();
    };

    const onTransitionEnd = (event) => {
      if (event.target !== element) return;
      cleanup();
    };

    const timer = setTimeout(cleanup, timeout);

    element.addEventListener("transitionend", onTransitionEnd);
  });
}

async function renderPageContent(app, html) {
  const pageContent = app.querySelector(".page-content");
  const pageInner = app.querySelector(".page-content__inner");
  const hasAppShell = !!pageContent && !!pageInner;

  if (!hasAppShell) {
    app.innerHTML = renderAppLayout(html);
    return;
  }

  pageContent.classList.add("page-transitioning");

  await waitForTransitionEnd(pageContent);

  pageInner.innerHTML = html;

  await forceNextFrame();

  pageContent.classList.remove("page-transitioning");

  await waitForTransitionEnd(pageContent);
}

/* =========================
   MATCH ROUTE
========================= */

function matchRoute(path) {
  for (const routePath in routes) {
    const routeParts = routePath.split("/");

    const pathParts = path.split("/");

    if (routeParts.length !== pathParts.length) {
      continue;
    }

    const params = {};

    const isMatch = routeParts.every((part, index) => {
      /* PARAM */

      if (part.startsWith(":")) {
        params[part.slice(1)] = pathParts[index];

        return true;
      }

      return part === pathParts[index];
    });

    if (isMatch) {
      return {
        route: routes[routePath],

        params,
      };
    }
  }

  return null;
}

/* =========================
   NAVIGATE
========================= */

export async function navigate(path, options = {}) {
  try {
    if (isNavigating) return;

    isNavigating = true;

    showLoading();

    const app = document.querySelector("#app");

    if (!app) {
      throw new Error("#app container tidak ditemukan");
    }

    /* MATCH */

    const matched = matchRoute(path);

    if (!matched) {
      await renderPageContent(
        app,
        `
        <div class="page-container">
          <h1>404</h1>
          <p>
            Halaman tidak ditemukan
          </p>
        </div>
      `,
      );

      return;
    }

    const { route, params } = matched;

    /* HISTORY */

    if (!options.replace) {
      window.history.pushState({}, "", path);
    }

    /* RENDER */

    const html = await route.render(params);

    await renderPageContent(app, html);

    /* INIT */

    if (typeof route.init === "function") {
      await route.init(params);
    }

    /* UI */

    initIcons();

    setActiveSidebar(path);
  } catch (err) {
    console.error("ROUTER ERROR:", err);

    const app = document.querySelector("#app");

    if (app) {
      await renderPageContent(
        app,
        `
        <div class="page-container">
          <h1>Terjadi Kesalahan</h1>

          <p>
            ${err.message}
          </p>
        </div>
      `,
      );
    }
  } finally {
    hideLoading();

    isNavigating = false;
  }
}

/* =========================
   GLOBAL
========================= */

window.navigate = navigate;

/* =========================
   POPSTATE
========================= */

window.addEventListener("popstate", () => {
  navigate(window.location.pathname, {
    replace: true,
  });
});
