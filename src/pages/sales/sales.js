import salesHtml from "./sales.html?raw";

import "./sales.css";

import { renderAppLayout } from "../../layouts/appLayout";

import { renderTable, renderRows } from "../../components/table";

import { renderModal } from "../../components/modal";

import { getSales, insertSales, updateSales, deleteSales } from "../../services/salesService";

let salesData = [];

let salesColumns = [];

export async function renderSalesPage() {
  salesData = await getSales();

  const formattedData = salesData.map((item) => ({
    ...item,

    aksi: `
        <div class="action-group">

          <button
            class="btn btn-warning btn-edit"
            data-id="${item.id}"
          >
            Edit
          </button>

          <button
            class="btn btn-danger btn-delete"
            data-id="${item.id}"
          >
            Hapus
          </button>

        </div>
      `,
  }));

  salesColumns = [
    {
      key: "nama_sales",
      label: "Nama Sales",
    },
    {
      key: "aksi",
      label: "Aksi",
    },
  ];

  const app = document.getElementById("app");

  app.innerHTML = renderAppLayout(salesHtml);

  document.getElementById("salesTable").innerHTML = renderTable({
    columns: salesColumns,
    data: formattedData,
    searchable: true,
    searchPlaceholder: "Cari sales...",
    tableId: "sales",
  });

  bindEvents();

  bindSearch(salesColumns, formattedData);
}

function bindEvents() {
  document.getElementById("btnTambahSales").addEventListener("click", openTambahModal);

  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      openEditModal(btn.dataset.id);
    });
  });

  document.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const confirmDelete = confirm("Hapus sales?");

      if (!confirmDelete) return;

      await deleteSales(btn.dataset.id);

      await renderSalesPage();
    });
  });
}

function bindSearch(columns, data) {
  const searchInput = document.getElementById("salesSearch");

  const tbody = document.getElementById("salesBody");

  searchInput.addEventListener("input", (e) => {
    const keyword = e.target.value.toLowerCase();

    const filtered = data.filter((item) => {
      return Object.values(item).join(" ").toLowerCase().includes(keyword);
    });

    tbody.innerHTML = renderRows(columns, filtered);
  });
}

function closeModal() {
  document.getElementById("modalContainer").innerHTML = "";
}

function bindOverlayClose() {
  document.getElementById("modalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "modalOverlay") {
      closeModal();
    }
  });
}

function openTambahModal() {
  const modalContainer = document.getElementById("modalContainer");

  modalContainer.innerHTML = renderModal(`

      <h2 style="margin-bottom:20px;">
        Tambah Sales
      </h2>

      <div class="form-group">
        <label>Nama Sales</label>

        <input id="namaSales" />
      </div>

      <button
        class="btn btn-success"
        id="btnSimpanSales"
      >
        Simpan
      </button>

    `);

  bindOverlayClose();

  document.getElementById("btnSimpanSales").addEventListener("click", simpanSales);
}

async function simpanSales() {
  const payload = {
    nama_sales: document.getElementById("namaSales").value,
  };

  await insertSales(payload);

  await renderSalesPage();
}

async function openEditModal(id) {
  const sales = salesData.find((item) => item.id === id);

  if (!sales) return;

  const modalContainer = document.getElementById("modalContainer");

  modalContainer.innerHTML = renderModal(`

      <h2 style="margin-bottom:20px;">
        Edit Sales
      </h2>

      <div class="form-group">
        <label>Nama Sales</label>

        <input
          id="editNamaSales"
          value="${sales.nama_sales}"
        />
      </div>

      <button
        class="btn btn-warning"
        id="btnUpdateSales"
      >
        Update
      </button>

    `);

  bindOverlayClose();

  document.getElementById("btnUpdateSales").addEventListener("click", async () => {
    const payload = {
      nama_sales: document.getElementById("editNamaSales").value,
    };

    await updateSales(id, payload);

    await renderSalesPage();
  });
}
