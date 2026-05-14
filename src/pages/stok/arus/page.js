import html from "./page.html?raw";
import "./page.css";
import { getArusStokMovements, getArusStokSummary } from "../../../services/arusStokService";

const state = {
  rawData: [],
  paging: {
    page: 1,
    perPage: 12,
    total: 0,
  },
  filters: {
    startDate: "",
    endDate: "",
    product: "Semua Produk",
    tipe: "Semua",
    noRef: "",
    search: "",
  },
  isLoading: false,
  productOptions: ["Semua Produk"],
};

const dom = {
  container: null,
  filterStartDate: null,
  filterEndDate: null,
  filterProduct: null,
  filterType: null,
  filterReference: null,
  filterSearch: null,
  btnResetFilter: null,
  btnExportStok: null,
  summaryTotalMasuk: null,
  summaryTotalKeluar: null,
  summarySaldoMovement: null,
  summaryTotalTransactions: null,
  tbody: null,
  stokTableInfo: null,
  stokPaginationInfo: null,
  stokPagination: null,
};

export function renderArusStokPage() {
  return html;
}

export async function initArusStokPage() {
  initDom();
  bindEvents();
  await refreshData();
}

function initDom() {
  dom.container = document.querySelector(".arus-stok-page");
  dom.filterStartDate = document.querySelector("#filterStartDate");
  dom.filterEndDate = document.querySelector("#filterEndDate");
  dom.filterProduct = document.querySelector("#filterProduct");
  dom.filterType = document.querySelector("#filterType");
  dom.filterReference = document.querySelector("#filterReference");
  dom.filterSearch = document.querySelector("#filterSearch");
  dom.btnResetFilter = document.querySelector("#btnResetFilter");
  dom.btnExportStok = document.querySelector("#btnExportStok");
  dom.summaryTotalMasuk = document.querySelector("#summaryTotalMasuk");
  dom.summaryTotalKeluar = document.querySelector("#summaryTotalKeluar");
  dom.summarySaldoMovement = document.querySelector("#summarySaldoMovement");
  dom.summaryTotalTransactions = document.querySelector("#summaryTotalTransactions");
  dom.tbody = document.querySelector("#arusStokTableBody");
  dom.stokTableInfo = document.querySelector("#stokTableInfo");
  dom.stokPaginationInfo = document.querySelector("#stokPaginationInfo");
  dom.stokPagination = document.querySelector("#stokPagination");
}

function bindEvents() {
  dom.container?.addEventListener("click", (event) => {
    const routeTarget = event.target.closest("[data-route]");
    if (!routeTarget) return;

    const route = routeTarget.dataset.route;
    if (!route) return;

    event.preventDefault();
    window.navigate(route);
  });

  dom.filterStartDate?.addEventListener("change", async (event) => {
    state.filters.startDate = event.target.value;
    state.paging.page = 1;
    await refreshData();
  });

  dom.filterEndDate?.addEventListener("change", async (event) => {
    state.filters.endDate = event.target.value;
    state.paging.page = 1;
    await refreshData();
  });

  dom.filterProduct?.addEventListener("change", async (event) => {
    state.filters.product = event.target.value;
    state.paging.page = 1;
    await refreshData();
  });

  dom.filterType?.addEventListener("change", async (event) => {
    state.filters.tipe = event.target.value;
    state.paging.page = 1;
    await refreshData();
  });

  dom.filterReference?.addEventListener(
    "input",
    debounce(async (event) => {
      state.filters.noRef = event.target.value;
      state.paging.page = 1;
      await refreshData();
    }, 220),
  );

  dom.filterSearch?.addEventListener(
    "input",
    debounce(async (event) => {
      state.filters.search = event.target.value;
      state.paging.page = 1;
      await refreshData();
    }, 220),
  );

  dom.btnResetFilter?.addEventListener("click", async () => {
    state.filters = {
      startDate: "",
      endDate: "",
      product: "Semua Produk",
      tipe: "Semua",
      noRef: "",
      search: "",
    };
    state.paging.page = 1;
    resetInputs();
    await refreshData();
  });

  dom.btnExportStok?.addEventListener("click", () => {
    exportCurrentData();
  });

  dom.stokPagination?.addEventListener("click", (event) => {
    const button = event.target.closest(".pagination-button");
    if (!button) return;

    const nextPage = Number(button.dataset.page);
    if (!nextPage || nextPage === state.paging.page) return;

    state.paging.page = nextPage;
    renderTable();
    renderPagination();
  });
}

function resetInputs() {
  if (!dom.filterStartDate || !dom.filterEndDate || !dom.filterProduct || !dom.filterType || !dom.filterReference || !dom.filterSearch) {
    return;
  }

  dom.filterStartDate.value = "";
  dom.filterEndDate.value = "";
  dom.filterProduct.value = "Semua Produk";
  dom.filterType.value = "Semua";
  dom.filterReference.value = "";
  dom.filterSearch.value = "";
}

async function refreshData() {
  setLoading(true);

  const [summaryResult, listResult] = await Promise.all([
    getArusStokSummary(state.filters),
    getArusStokMovements({
      page: state.paging.page,
      perPage: state.paging.perPage,
      filters: state.filters,
    }),
  ]);

  state.rawData = listResult.data || [];
  state.paging.total = listResult.count || 0;
  state.productOptions = ["Semua Produk", ...(summaryResult.products || [])];

  renderProductOptions();
  renderSummary(summaryResult);
  renderTable();
  renderPagination();
  setLoading(false);
}

function renderProductOptions() {
  if (!dom.filterProduct) return;

  dom.filterProduct.innerHTML = state.productOptions.map((product) => `<option value="${product}">${product}</option>`).join("");

  dom.filterProduct.value = state.filters.product;
}

function setLoading(isLoading) {
  state.isLoading = isLoading;
  if (isLoading) {
    dom.tbody.innerHTML = renderSkeletonRows(6);
  }
}

function renderSummary(summary) {
  dom.summaryTotalMasuk.textContent = formatCurrency(summary.totalMasuk);
  dom.summaryTotalKeluar.textContent = formatCurrency(summary.totalKeluar);
  dom.summarySaldoMovement.textContent = formatCurrency(summary.saldoMovement);
  dom.summaryTotalTransactions.textContent = formatNumber(summary.totalTransactions);
}

function renderTable() {
  if (!dom.tbody) return;

  if (state.isLoading) {
    dom.tbody.innerHTML = renderSkeletonRows(6);
    return;
  }

  if (!state.rawData.length) {
    dom.tbody.innerHTML = `
      <tr>
        <td colspan="10" class="empty-cell">
          Tidak ada arus stok yang cocok dengan filter Anda.
        </td>
      </tr>
    `;
    updateTableInfo();
    return;
  }

  dom.tbody.innerHTML = state.rawData
    .map((item) => {
      return `
        <tr>
          <td class="text-center">${formatDate(item.tanggal)}</td>
          <td>${item.no_ref}</td>
          <td>
            <span class="badge-status ${getBadgeClass(item.tipe)}">
              ${item.tipe}
            </span>
          </td>
          <td>${item.sumber}</td>
          <td>${item.nama_produk}</td>
          <td class="text-right">${formatNumber(item.masuk)}</td>
          <td class="text-right">${formatNumber(item.keluar)}</td>
          <td class="text-right">${formatNumber(item.saldo)}</td>
          <td class="text-right">${formatCurrency(item.hpp_snapshot)}</td>
          <td>${item.keterangan}</td>
        </tr>
      `;
    })
    .join("");

  updateTableInfo();
}

function renderSkeletonRows(count) {
  return Array.from({ length: count })
    .map(
      () => `
        <tr class="skeleton-row">
          <td colspan="10" class="skeleton-cell"></td>
        </tr>
      `,
    )
    .join("");
}

function updateTableInfo() {
  const total = state.paging.total;
  const start = total === 0 ? 0 : (state.paging.page - 1) * state.paging.perPage + 1;
  const end = Math.min(state.paging.page * state.paging.perPage, total);

  dom.stokTableInfo.textContent = `Menampilkan ${start}-${end} dari ${total} data`;
  dom.stokPaginationInfo.textContent = `Menampilkan ${total} data`;
}

function renderPagination() {
  if (!dom.stokPagination) return;

  const totalPage = Math.max(1, Math.ceil(state.paging.total / state.paging.perPage));

  dom.stokPagination.innerHTML = Array.from({ length: totalPage })
    .map((_, index) => {
      const page = index + 1;
      return `
        <button
          type="button"
          class="pagination-button ${page === state.paging.page ? "active" : ""}"
          data-page="${page}"
        >
          ${page}
        </button>
      `;
    })
    .join("");
}

function formatCurrency(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("id-ID");
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getBadgeClass(tipe) {
  if (tipe === "Masuk") return "badge-status--masuk";
  if (tipe === "Keluar") return "badge-status--keluar";
  return "badge-status--saldo";
}

function debounce(fn, delay) {
  let timer = null;

  return (...args) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

async function exportCurrentData() {
  const exportResult = await getArusStokMovements({
    page: 1,
    perPage: 9999,
    filters: state.filters,
  });

  if (!exportResult.data.length) {
    alert("Tidak ada data untuk diekspor.");
    return;
  }

  const headers = ["Tanggal", "No Ref", "Tipe", "Sumber", "Nama Produk", "Masuk", "Keluar", "Saldo", "HPP", "Keterangan"];

  const csvRows = [headers.join(",")];

  exportResult.data.forEach((item) => {
    csvRows.push([formatDate(item.tanggal), item.no_ref, item.tipe, item.sumber, item.nama_produk, item.masuk, item.keluar, item.saldo, item.hpp_snapshot, item.keterangan.replace(/"/g, '""')].map((value) => `"${value ?? ""}"`).join(","));
  });

  const csv = csvRows.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `arus-stok-${new Date().toISOString().slice(0, 10)}.csv`;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
