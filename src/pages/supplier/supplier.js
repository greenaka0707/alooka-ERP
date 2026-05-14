import supplierHtml from "./supplier.html?raw";

import "./supplier.css";

import { renderAppLayout } from "../../layouts/appLayout";

import { renderTable, renderRows } from "../../components/table";

import { renderModal } from "../../components/modal";

import { getSupplier, insertSupplier, updateSupplier, deleteSupplier } from "../../services/supplierService";

let supplierData = [];

let supplierColumns = [];

export async function renderSupplierPage() {
  supplierData = await getSupplier();

  const formattedData = supplierData.map((item) => ({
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

  supplierColumns = [
    {
      key: "nama_supplier",
      label: "Nama Supplier",
    },
    {
      key: "aksi",
      label: "Aksi",
    },
  ];

  const app = document.getElementById("app");

  app.innerHTML = renderAppLayout(supplierHtml);

  document.getElementById("supplierTable").innerHTML = renderTable({
    columns: supplierColumns,
    data: formattedData,
    searchable: true,
    searchPlaceholder: "Cari supplier...",
    tableId: "supplier",
  });

  bindEvents();

  bindSearch(supplierColumns, formattedData);
}

function bindEvents() {
  document.getElementById("btnTambahSupplier").addEventListener("click", openTambahModal);

  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      openEditModal(btn.dataset.id);
    });
  });

  document.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const confirmDelete = confirm("Hapus supplier?");

      if (!confirmDelete) return;

      await deleteSupplier(btn.dataset.id);

      await renderSupplierPage();
    });
  });
}

function bindSearch(columns, data) {
  const searchInput = document.getElementById("supplierSearch");

  const tbody = document.getElementById("supplierBody");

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
        Tambah Supplier
      </h2>

      <div class="form-group">
        <label>Nama Supplier</label>

        <input id="namaSupplier" />
      </div>

      <button
        class="btn btn-success"
        id="btnSimpanSupplier"
      >
        Simpan
      </button>

    `);

  bindOverlayClose();

  document.getElementById("btnSimpanSupplier").addEventListener("click", simpanSupplier);
}

async function simpanSupplier() {
  const payload = {
    nama_supplier: document.getElementById("namaSupplier").value,
  };

  await insertSupplier(payload);

  await renderSupplierPage();
}

async function openEditModal(id) {
  const supplier = supplierData.find((item) => item.id === id);

  if (!supplier) return;

  const modalContainer = document.getElementById("modalContainer");

  modalContainer.innerHTML = renderModal(`

      <h2 style="margin-bottom:20px;">
        Edit Supplier
      </h2>

      <div class="form-group">
        <label>Nama Supplier</label>

        <input
          id="editNamaSupplier"
          value="${supplier.nama_supplier}"
        />
      </div>

      <button
        class="btn btn-warning"
        id="btnUpdateSupplier"
      >
        Update
      </button>

    `);

  bindOverlayClose();

  document.getElementById("btnUpdateSupplier").addEventListener("click", async () => {
    const payload = {
      nama_supplier: document.getElementById("editNamaSupplier").value,
    };

    await updateSupplier(id, payload);

    await renderSupplierPage();
  });
}
