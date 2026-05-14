export function initTableResize(selector = ".table") {
  const table = document.querySelector(selector);

  if (!table) return;

  /* PREVENT DUPLICATE */

  table.dataset.resizeInit = "true";

  const headers = table.querySelectorAll("th");

  const cols = table.querySelectorAll("col");

  headers.forEach((th, index) => {
    const handle = th.querySelector(".resize-handle");

    const col = cols[index];

    if (!handle || !col) return;

    /* IMPORTANT */

    th.style.position = "relative";

    /* HANDLE STYLE */

    Object.assign(handle.style, {
      position: "absolute",
      top: "0",
      right: "-3px",
      width: "6px",
      height: "100%",
      cursor: "col-resize",
      userSelect: "none",
      zIndex: "1",
      pointerEvents: "auto",
    });

    let startX = 0;

    let startWidth = 0;

    let isResizing = false;

    function onMouseMove(e) {
      if (!isResizing) return;

      const width = startWidth + (e.pageX - startX);

      if (width < 80) return;

      col.style.width = `${width}px`;
    }

    function onMouseUp() {
      isResizing = false;

      document.body.style.cursor = "";

      document.body.style.userSelect = "";

      document.removeEventListener("mousemove", onMouseMove);

      document.removeEventListener("mouseup", onMouseUp);
    }

    handle.addEventListener("mousedown", (e) => {
      e.preventDefault();

      e.stopPropagation();

      isResizing = true;

      startX = e.pageX;

      startWidth = th.offsetWidth;

      document.body.style.cursor = "col-resize";

      document.body.style.userSelect = "none";

      document.addEventListener("mousemove", onMouseMove);

      document.addEventListener("mouseup", onMouseUp);
    });
  });
}
