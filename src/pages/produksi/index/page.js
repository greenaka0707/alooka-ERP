import html from "./page.html?raw";

import "./page.css";

import { initTableResize } from "../../../utils/initTableResize";

/* =========================
   STATE
========================= */

const state = {
  rawData: [],

  filteredData: [],

  currentPage: 1,

  perPage: 10,

  currentStatus: "Pending Kirim",

  search: "",

  startDate: "",

  endDate: "",
};

/* =========================
   DOM
========================= */

const dom = {};

/* =========================
   RENDER
========================= */

export function renderProduksiPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initProduksiPage() {
  initDom();

  initTableResize();

  bindEvents();

  await loadData();

  applyFilters();
}

/* =========================
   DOM INIT
========================= */

function initDom() {
  dom.tbody = document.querySelector("#produksiTableBody");

  dom.tabs = document.querySelectorAll(".tab-button");

  dom.searchInput = document.querySelector("#searchInput");

  dom.startDate = document.querySelector("#startDate");

  dom.endDate = document.querySelector("#endDate");

  dom.pagination = document.querySelector("#pagination");

  dom.tableInfo = document.querySelector("#tableInfo");
}

/* =========================
   MOCK DATA
========================= */

async function loadData() {
  state.rawData = [
    {
      id: 1,

      no_produksi: "PROD-20260513-001",

      tanggal: "2026-05-13",

      nama_produk: "RB Grade A",

      qty_target: 100,

      qty_hasil: 0,

      status: "Pending Kirim",
    },

    {
      id: 2,

      no_produksi: "PROD-20260513-002",

      tanggal: "2026-05-13",

      nama_produk: "RB Grade B",

      qty_target: 100,

      qty_hasil: 40,

      status: "Parsial",
    },

    {
      id: 3,

      no_produksi: "PROD-20260513-003",

      tanggal: "2026-05-12",

      nama_produk: "Ground Coffee A",

      qty_target: 50,

      qty_hasil: 50,

      status: "Selesai",
    },
  ];
}

/* =========================
   FILTER ENGINE
========================= */

function applyFilters() {
  let data = Array.isArray(state.rawData) ? [...state.rawData] : [];

  /* STATUS */

  if (state.currentStatus !== "Semua") {
    data = data.filter((item) => item.status === state.currentStatus);
  }

  /* SEARCH */

  if (state.search) {
    const q = state.search.toLowerCase();

    data = data.filter((item) => item.no_produksi?.toLowerCase().includes(q) || item.nama_produk?.toLowerCase().includes(q));
  }

  /* DATE */

  if (state.startDate) {
    data = data.filter((item) => item.tanggal >= state.startDate);
  }

  if (state.endDate) {
    data = data.filter((item) => item.tanggal <= state.endDate);
  }

  state.filteredData = data;

  renderTable();

  renderPagination();
}

/* =========================
   RENDER TABLE
========================= */

function renderTable() {
  if (!dom.tbody) return;

  const start = (state.currentPage - 1) * state.perPage;

  const end = start + state.perPage;

  const rows = state.filteredData.slice(start, end);

  /* EMPTY */

  if (!rows.length) {
    dom.tbody.innerHTML = `
      <tr>
        <td
          colspan="7"
          class="empty-cell"
        >
          Tidak ada data produksi
        </td>
      </tr>
    `;

    renderTableInfo();

    return;
  }

  /* RENDER */

  dom.tbody.innerHTML = rows
    .map((item) => {
      const progress = item.qty_target > 0 ? Math.min(Math.round((item.qty_hasil / item.qty_target) * 100), 100) : 0;

      return `
        <tr
          class="clickable-row"
          data-id="${item.id}"
        >
          <td>
            ${item.no_produksi || "-"}
          </td>

          <td>
            ${item.tanggal ? new Date(item.tanggal).toLocaleDateString("id-ID") : "-"}
          </td>

          <td>
            ${item.nama_produk || "-"}
          </td>

          <td>
            ${item.qty_target || 0} kg
          </td>

          <td>
            ${item.qty_hasil || 0} kg
          </td>

          <td>
            <div class="progress-wrapper">
              <div class="progress-text">
                <span>
                  ${item.qty_hasil || 0}
                  /
                  ${item.qty_target || 0}
                  kg
                </span>

                <span>
                  ${progress}%
                </span>
              </div>

              <div class="progress-bar">
                <div
                  class="progress-fill"
                  style="
                    width:
                    ${progress}%;
                  "
                ></div>
              </div>
            </div>
          </td>

          <td>
            <span
              class="
                status-badge
                ${getStatusClass(item.status)}
              "
            >
              ${item.status || "-"}
            </span>
          </td>
        </tr>
      `;
    })
    .join("");

  renderTableInfo();
}

/* =========================
   STATUS CLASS
========================= */

function getStatusClass(status) {
  switch (status) {
    case "Pending Kirim":
      return "status-pending";

    case "Dikirim":
      return "status-dikirim";

    case "Parsial":
      return "status-parsial";

    case "Selesai":
      return "status-selesai";

    case "Void":
      return "status-void";

    default:
      return "status-pending";
  }
}

/* =========================
   PAGINATION
========================= */

function renderPagination() {
  if (!dom.pagination) return;

  const totalPage = Math.ceil(state.filteredData.length / state.perPage) || 1;

  let html = "";

  for (let i = 1; i <= totalPage; i++) {
    html += `
      <button
        class="
          pagination-button
          ${i === state.currentPage ? "active" : ""}
        "
        data-page="${i}"
      >
        ${i}
      </button>
    `;
  }

  dom.pagination.innerHTML = html;
}

/* =========================
   TABLE INFO
========================= */

function renderTableInfo() {
  if (!dom.tableInfo) return;

  const total = state.filteredData.length;

  if (total === 0) {
    dom.tableInfo.innerHTML = `
      Menampilkan 0 data
    `;

    return;
  }

  const start = (state.currentPage - 1) * state.perPage + 1;

  const end = Math.min(state.currentPage * state.perPage, total);

  dom.tableInfo.innerHTML = `
    Menampilkan
    ${start}-${end}
    dari
    ${total}
    data
  `;
}

/* =========================
   EVENTS
========================= */

function bindEvents() {
  /* TAB */

  dom.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      dom.tabs.forEach((t) => t.classList.remove("active"));

      tab.classList.add("active");

      state.currentStatus = tab.dataset.status;

      state.currentPage = 1;

      applyFilters();
    });
  });

  /* SEARCH */

  dom.searchInput?.addEventListener("input", (e) => {
    state.search = e.target.value;

    state.currentPage = 1;

    applyFilters();
  });

  /* DATE */

  dom.startDate?.addEventListener("change", (e) => {
    state.startDate = e.target.value;

    applyFilters();
  });

  dom.endDate?.addEventListener("change", (e) => {
    state.endDate = e.target.value;

    applyFilters();
  });

  /* PAGINATION */

  dom.pagination?.addEventListener("click", (e) => {
    const button = e.target.closest(".pagination-button");

    if (!button) return;

    state.currentPage = Number(button.dataset.page);

    renderTable();

    renderPagination();
  });

  /* ROW CLICK */

  dom.tbody?.addEventListener("click", (e) => {
    const row = e.target.closest(".clickable-row");

    if (!row) return;

    const id = row.dataset.id;

    if (!id) return;

    window.navigate(`/produksi/detail/${id}`);
  });
}
