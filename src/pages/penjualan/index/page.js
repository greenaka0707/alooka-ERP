import html from "./page.html?raw";

import "./page.css";
import "../../../styles/tab.css";

import { getPenjualan, updateStatusPenjualan } from "../services/penjualanService";

import { initTableResize } from "../../../utils/initTableResize";

/* =========================
   STATE
========================= */

const state = {
  rawData: [],
  filteredData: [],
  totalData: 0,

  status: "Pending",

  search: "",

  currentPage: 1,

  perPage: 10,

  sortField: "tanggal",

  sortDirection: "desc",

  startDate: "",

  endDate: "",
};

/* =========================
   RENDER
========================= */

export function renderPenjualanPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initPenjualanPage() {
  initDom();

  initTableResize();

  bindEvents();

  await loadData();

  applyFilters();
}

/* =========================
   DOM
========================= */

const dom = {};

function initDom() {
  dom.tbody = document.querySelector("#penjualanTableBody");

  dom.searchInput = document.querySelector("#searchInput");

  dom.tabs = document.querySelectorAll(".tab-button");

  dom.startDate = document.querySelector("#startDate");

  dom.endDate = document.querySelector("#endDate");

  dom.pagination = document.querySelector("#pagination");

  dom.tableInfo = document.querySelector("#tableInfo");
}

/* =========================
   LOAD
========================= */

async function loadData() {
  try {
    const result = await getPenjualan({
      page: state.currentPage,

      perPage: 9999,

      search: state.search,

      status: state.status === "Semua" ? "" : state.status,

      startDate: state.startDate,

      endDate: state.endDate,

      sortField: state.sortField,

      sortDirection: state.sortDirection,
    });

    state.rawData = result.data || [];

    state.totalData = result.count || 0;
  } catch (err) {
    console.error("LOAD PENJUALAN ERROR:", err);

    state.rawData = [];

    state.totalData = 0;
  }
}

/* =========================
   FILTER ENGINE
========================= */

function applyFilters() {
  let data = Array.isArray(state.rawData) ? [...state.rawData] : [];

  /* SEARCH */

  if (state.search) {
    const q = state.search.toLowerCase();

    data = data.filter((item) => {
      return item.no_invoice?.toLowerCase().includes(q) || item.customer?.nama_customer?.toLowerCase().includes(q);
    });
  }

  /* DATE */

  if (state.startDate) {
    data = data.filter((item) => item.tanggal >= state.startDate);
  }

  if (state.endDate) {
    data = data.filter((item) => item.tanggal <= state.endDate);
  }

  /* SORT */

  data.sort((a, b) => {
    let valA = a[state.sortField] || "";

    let valB = b[state.sortField] || "";

    if (state.sortField === "tanggal") {
      valA = new Date(valA);

      valB = new Date(valB);
    }

    return state.sortDirection === "asc" ? (valA > valB ? 1 : -1) : valA < valB ? 1 : -1;
  });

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
          colspan="6"
          class="empty-cell"
        >
          Tidak ada data
        </td>
      </tr>
    `;

    renderTableInfo();

    return;
  }

  /* RENDER */

  dom.tbody.innerHTML = rows
    .map((item) => {
      const currentStatus = item.status_pengiriman || item.status || "Pending";

      const isVoid = currentStatus === "Void";

      return `
        <tr
          class="clickable-row"
          data-id="${item.id}"
        >
          <td>
            ${item.no_invoice || "-"}
          </td>

          <td>
            ${item.tanggal ? new Date(item.tanggal).toLocaleDateString("id-ID") : "-"}
          </td>

          <td>
            ${item.customer?.nama_customer || "-"}
          </td>

          <td>
            ${item.pembayaran || "-"}
          </td>

          <td>
            Rp ${Number(item.total || 0).toLocaleString("id-ID")}
          </td>

          <td>
            <select
              class="status-select-inline"
              data-id="${item.id}"
              ${isVoid ? "disabled" : ""}
            >
              <option
                value="Pending"
                ${currentStatus === "Pending" ? "selected" : ""}
              >
                Pending
              </option>

              <option
                value="Dikemas"
                ${currentStatus === "Dikemas" ? "selected" : ""}
              >
                Dikemas
              </option>

              <option
                value="Dikirim"
                ${currentStatus === "Dikirim" ? "selected" : ""}
              >
                Dikirim
              </option>

              <option
                value="Void"
                ${currentStatus === "Void" ? "selected" : ""}
              >
                Void
              </option>
            </select>
          </td>
        </tr>
      `;
    })
    .join("");

  renderTableInfo();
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
    dom.tableInfo.innerHTML = `Menampilkan 0 dari 0 data`;

    return;
  }

  const start = (state.currentPage - 1) * state.perPage + 1;

  const end = Math.min(state.currentPage * state.perPage, total);

  dom.tableInfo.innerHTML = `
    Menampilkan
    <strong>
      ${start}-${end}
    </strong>
    dari
    <strong>
      ${total}
    </strong>
    data
  `;
}

/* =========================
   EVENTS
========================= */

function bindEvents() {
  /* SEARCH */

  dom.searchInput?.addEventListener("input", async (e) => {
    state.search = e.target.value;

    state.currentPage = 1;

    await loadData();

    applyFilters();
  });

  /* TAB */

  dom.tabs.forEach((tab) => {
    tab.addEventListener("click", async () => {
      dom.tabs.forEach((t) => t.classList.remove("active"));

      tab.classList.add("active");

      state.status = tab.dataset.status;

      state.currentPage = 1;

      await loadData();

      applyFilters();
    });
  });

  /* DATE */

  dom.startDate?.addEventListener("change", async (e) => {
    state.startDate = e.target.value;

    state.currentPage = 1;

    await loadData();

    applyFilters();
  });

  dom.endDate?.addEventListener("change", async (e) => {
    state.endDate = e.target.value;

    state.currentPage = 1;

    await loadData();

    applyFilters();
  });

  /* PAGINATION */

  dom.pagination?.addEventListener("click", (e) => {
    const btn = e.target.closest(".pagination-button");

    if (!btn) return;

    state.currentPage = Number(btn.dataset.page);

    renderTable();

    renderPagination();
  });

  /* ROW NAVIGATION */

  dom.tbody?.addEventListener("click", (e) => {
    const row = e.target.closest(".clickable-row");

    if (!row) return;

    if (e.target.closest(".status-select-inline")) {
      return;
    }

    const id = row.dataset.id;

    window.navigate(`/penjualan/detail/${id}`);
  });

  /* STATUS UPDATE */

  dom.tbody?.addEventListener("change", async (e) => {
    if (!e.target.classList.contains("status-select-inline")) {
      return;
    }

    const id = e.target.dataset.id;

    const newStatus = e.target.value;

    const confirmUpdate = confirm(`Apakah Anda yakin ingin mengubah status menjadi "${newStatus}"?`);

    if (!confirmUpdate) {
      renderTable();

      return;
    }

    try {
      const result = await updateStatusPenjualan(id, newStatus);

      if (!result.success) {
        throw new Error(result.error);
      }

      alert("Status berhasil diperbarui!");

      await loadData();

      applyFilters();
    } catch (err) {
      console.error("UPDATE STATUS ERROR:", err);

      alert("Gagal memperbarui status.");

      await loadData();

      applyFilters();
    }
  });
}
