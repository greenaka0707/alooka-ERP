import customerHtml from "./customer.html?raw";

import "./customer.css";

import { renderAppLayout } from "../../layouts/appLayout";

import { renderTable, renderRows } from "../../components/table";

import { renderModal } from "../../components/modal";

import { getCustomer, insertCustomer, updateCustomer, deleteCustomer } from "../../services/customerService";

let customerData = [];

let customerColumns = [];

export async function renderCustomerPage() {
  customerData = await getCustomer();

  const formattedData = customerData.map((item) => ({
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

  customerColumns = [
    {
      key: "nama_customer",
      label: "Nama Customer",
    },
    {
      key: "aksi",
      label: "Aksi",
    },
  ];

  const app = document.getElementById("app");

  app.innerHTML = renderAppLayout(customerHtml);

  document.getElementById("customerTable").innerHTML = renderTable({
    columns: customerColumns,
    data: formattedData,
    searchable: true,
    searchPlaceholder: "Cari customer...",
    tableId: "customer",
  });

  bindEvents();

  bindSearch(customerColumns, formattedData);
}

function bindEvents() {
  document.getElementById("btnTambahCustomer").addEventListener("click", openTambahModal);

  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      openEditModal(btn.dataset.id);
    });
  });

  document.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const confirmDelete = confirm("Hapus customer?");

      if (!confirmDelete) return;

      await deleteCustomer(btn.dataset.id);

      await renderCustomerPage();
    });
  });
}

function bindSearch(columns, data) {
  const searchInput = document.getElementById("customerSearch");

  const tbody = document.getElementById("customerBody");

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
        Tambah Customer
      </h2>

      <div class="form-group">
        <label>Nama Customer</label>

        <input id="namaCustomer" />
      </div>

      <button
        class="btn btn-success"
        id="btnSimpanCustomer"
      >
        Simpan
      </button>

    `);

  bindOverlayClose();

  document.getElementById("btnSimpanCustomer").addEventListener("click", simpanCustomer);
}

async function simpanCustomer() {
  const payload = {
    nama_customer: document.getElementById("namaCustomer").value,
  };

  await insertCustomer(payload);

  await renderCustomerPage();
}

async function openEditModal(id) {
  const customer = customerData.find((item) => item.id === id);

  if (!customer) return;

  const modalContainer = document.getElementById("modalContainer");

  modalContainer.innerHTML = renderModal(`

      <h2 style="margin-bottom:20px;">
        Edit Customer
      </h2>

      <div class="form-group">
        <label>Nama Customer</label>

        <input
          id="editNamaCustomer"
          value="${customer.nama_customer}"
        />
      </div>

      <button
        class="btn btn-warning"
        id="btnUpdateCustomer"
      >
        Update
      </button>

    `);

  bindOverlayClose();

  document.getElementById("btnUpdateCustomer").addEventListener("click", async () => {
    const payload = {
      nama_customer: document.getElementById("editNamaCustomer").value,
    };

    await updateCustomer(id, payload);

    await renderCustomerPage();
  });
}
