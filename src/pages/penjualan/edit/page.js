import html from "./page.html?raw";

import "./page.css";

import TomSelect from "tom-select";

import { getCustomers, getSales, getProduk, getDetailPenjualan, updatePenjualan } from "../services/penjualanService";

/* =========================
   STATE
========================= */

const state = {
  customers: [],
  sales: [],
  produk: [],
  currentId: null,
};

let customerTomSelect = null;

let salesTomSelect = null;

const rowTomSelects = new Map();

let isSubmitting = false;

/* =========================
   RENDER
========================= */

export function renderEditPenjualanPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initEditPenjualanPage(input) {
  try {
    const id = input && typeof input === "object" ? input.id : input;

    console.log("EDIT ID:", id);

    if (!id || id === "undefined") {
      alert("ID transaksi tidak ditemukan.");

      return window.navigate("/penjualan");
    }

    state.currentId = id;

    /* RESET */

    resetPage();

    /* LOAD MASTER */

    await loadMasterData();

    /* EVENTS */

    initGlobalEvents();

    /* GET DETAIL */

    const data = await getDetailPenjualan(id);

    if (!data) {
      alert("Data transaksi tidak ditemukan.");

      return window.navigate("/penjualan");
    }

    /* POPULATE */

    populateForm(data);

    const title = document.querySelector(".page-title");

    if (title) {
      title.innerText = "Edit Transaksi Penjualan";
    }
  } catch (err) {
    console.error("INIT EDIT ERROR:", err);
  }
}

/* =========================
   RESET PAGE
========================= */

function resetPage() {
  destroyAllTomSelect();

  rowTomSelects.clear();

  const tbody = document.querySelector("#itemBody");

  if (tbody) {
    tbody.innerHTML = "";
  }

  renderEmptyRow();
}

/* =========================
   DESTROY
========================= */

function destroyAllTomSelect() {
  customerTomSelect?.destroy();

  salesTomSelect?.destroy();

  customerTomSelect = null;

  salesTomSelect = null;

  document.querySelectorAll(".produk-select").forEach((el) => {
    el.tomselect?.destroy();
  });
}

/* =========================
   EVENTS
========================= */

function initGlobalEvents() {
  const btnTambah = document.querySelector("#btnTambahItem");

  const btnSimpan = document.querySelector("#btnSimpan");

  /* ADD ITEM */

  if (btnTambah) {
    btnTambah.replaceWith(btnTambah.cloneNode(true));

    const freshBtnTambah = document.querySelector("#btnTambahItem");

    freshBtnTambah.onclick = () => {
      if (freshBtnTambah.disabled) return;

      freshBtnTambah.disabled = true;

      addItemRow();

      setTimeout(() => {
        freshBtnTambah.disabled = false;
      }, 150);
    };
  }

  /* SUBMIT */

  if (btnSimpan) {
    btnSimpan.replaceWith(btnSimpan.cloneNode(true));

    const freshBtn = document.querySelector("#btnSimpan");

    freshBtn.onclick = () => {
      handleSubmit();
    };
  }

  /* AUTO CALCULATE */

  ["#ongkir", "#bayar"].forEach((selector) => {
    const el = document.querySelector(selector);

    if (el) {
      el.oninput = () => {
        calculateAll();
      };
    }
  });
}

/* =========================
   LOAD MASTER
========================= */

async function loadMasterData() {
  try {
    const [customers, sales, produk] = await Promise.all([getCustomers(), getSales(), getProduk()]);

    state.customers = customers || [];

    state.sales = sales || [];

    state.produk = produk || [];

    initDropdowns();
  } catch (err) {
    console.error("LOAD MASTER ERROR:", err);
  }
}

/* =========================
   DROPDOWNS
========================= */

function initDropdowns() {
  const custEl = document.querySelector("#customer");

  const salesEl = document.querySelector("#sales");

  /* DESTROY OLD */

  customerTomSelect?.destroy();

  salesTomSelect?.destroy();

  /* CUSTOMER */

  if (custEl) {
    createNativeOptions(custEl, state.customers, "nama_customer");

    customerTomSelect = new TomSelect(custEl, {
      placeholder: "Pilih Customer",

      create: false,
    });
  }

  /* SALES */

  if (salesEl) {
    createNativeOptions(salesEl, state.sales, "nama_sales");

    salesTomSelect = new TomSelect(salesEl, {
      placeholder: "Pilih Sales",

      create: false,
    });
  }
}

/* =========================
   POPULATE FORM
========================= */

function populateForm(data) {
  /* HEADER */

  setValue("#noInvoice", data.no_invoice);

  setValue("#tanggal", data.tanggal ? data.tanggal.split("T")[0] : "");

  setValue("#pembayaran", data.pembayaran || "CASH");

  setValue("#bank", data.bank);

  setValue("#status", data.status_pengiriman || "Pending");

  setValue("#jatuhTempo", data.jatuh_tempo || "");

  setValue("#keterangan", data.keterangan);

  setValue("#ongkir", data.ongkir || 0);

  setValue("#bayar", data.bayar || 0);

  /* TOMSELECT */

  customerTomSelect?.setValue(String(data.customer_id || ""), true);

  salesTomSelect?.setValue(String(data.sales_id || ""), true);

  /* ITEMS */

  const tbody = document.querySelector("#itemBody");

  if (tbody) {
    tbody.innerHTML = "";
  }

  /* REMOVE DUPLICATE ITEM */

  const uniqueItems = [];

  const seen = new Set();

  (data.penjualan_detail || []).forEach((item) => {
    const key = item.produk_id;

    if (seen.has(key)) return;

    seen.add(key);

    uniqueItems.push(item);
  });

  /* RENDER ITEMS */

  if (uniqueItems.length > 0) {
    uniqueItems.forEach((item) => {
      addItemRow(item);
    });
  } else {
    renderEmptyRow();
  }

  calculateAll();
}

/* =========================
   ADD ITEM ROW
========================= */

function addItemRow(itemData = null) {
  const tbody = document.querySelector("#itemBody");

  if (!tbody) return;

  tbody.querySelector(".empty-row")?.remove();

  const tr = document.createElement("tr");

  const rowId = "row-" + Math.random().toString(36).substr(2, 9);

  tr.setAttribute("id", rowId);

  tr.innerHTML = `
    <td>
      <select class="produk-select">
        <option value="">
          Pilih produk
        </option>
      </select>
    </td>

    <td>
      <input
        type="number"
        class="input item-qty"
        value="${itemData?.qty || 1}"
        min="1"
      />
    </td>

    <td>
      <input
        type="number"
        class="input item-harga"
        value="${itemData?.harga || 0}"
        min="0"
      />
    </td>

    <td>
      <input
        type="number"
        class="input item-diskon"
        value="${itemData?.diskon || 0}"
        min="0"
      />
    </td>

    <td>
      <div class="subtotal-text">
        Rp 0
      </div>
    </td>

    <td>
      <button
        type="button"
        class="btn-delete-item"
      >
        ✕
      </button>
    </td>
  `;

  tbody.appendChild(tr);

  initRowLogic(tr, itemData, rowId);
}

/* =========================
   ROW LOGIC
========================= */

function initRowLogic(row, itemData, rowId) {
  const selectEl = row.querySelector(".produk-select");

  createNativeOptions(selectEl, state.produk, "nama_produk");

  let isInitialSet = true;

  const tom = new TomSelect(selectEl, {
    placeholder: "Cari produk...",

    onChange: (id) => {
      if (isInitialSet) return;

      const prod = state.produk.find((p) => String(p.id) === String(id));

      if (prod) {
        row.querySelector(".item-harga").value = prod.harga_jual || 0;

        calculateAll();
      }
    },
  });

  rowTomSelects.set(rowId, tom);

  /* SET VALUE */

  if (itemData) {
    const produkId = itemData.produk_id || itemData.produk?.id || "";

    tom.setValue(String(produkId), true);
  }

  requestAnimationFrame(() => {
    isInitialSet = false;
  });

  /* INPUT EVENTS */

  row.querySelectorAll("input").forEach((input) => {
    input.oninput = () => {
      calculateAll();
    };
  });

  /* DELETE */

  row.querySelector(".btn-delete-item").onclick = () => {
    tom.destroy();

    rowTomSelects.delete(rowId);

    row.remove();

    if (!document.querySelector("#itemBody tr")) {
      renderEmptyRow();
    }

    calculateAll();
  };
}

/* =========================
   CALCULATE
========================= */

function calculateAll() {
  const items = getItemsPayload();

  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);

  const totalDiskon = items.reduce((sum, item) => sum + item.diskon, 0);

  const ongkir = Number(getValue("#ongkir") || 0);

  const total = subtotal + ongkir;

  const bayar = Number(getValue("#bayar") || 0);

  const sisa = Math.max(total - bayar, 0);

  /* UPDATE ROW UI */

  const rows = [...document.querySelectorAll("#itemBody tr")].filter((row) => {
    return !row.classList.contains("empty-row") && row.querySelector(".produk-select");
  });

  rows.forEach((row) => {
    const qty = Math.max(Number(row.querySelector(".item-qty").value || 0), 0);

    const harga = Math.max(Number(row.querySelector(".item-harga").value || 0), 0);

    const diskon = Math.max(Number(row.querySelector(".item-diskon").value || 0), 0);

    const subtotalRow = Math.max(qty * harga - diskon, 0);

    row.querySelector(".subtotal-text").textContent = formatRupiah(subtotalRow);
  });

  /* HEADER */

  setText("#subtotalText", formatRupiah(subtotal));

  setText("#diskonText", formatRupiah(totalDiskon));

  setText("#totalText", formatRupiah(total));

  setText("#sisaText", formatRupiah(sisa));
}

/* =========================
   GET ITEMS
========================= */

function getItemsPayload() {
  const rows = [...document.querySelectorAll("#itemBody tr")].filter((row) => {
    return !row.classList.contains("empty-row") && row.querySelector(".produk-select");
  });

  const map = new Map();

  rows.forEach((row) => {
    const rowId = row.getAttribute("id");

    const tom = rowTomSelects.get(rowId);

    const produk_id = tom?.getValue();

    if (!produk_id) return;

    const qty = Math.max(Number(row.querySelector(".item-qty").value || 0), 0);

    const harga = Math.max(Number(row.querySelector(".item-harga").value || 0), 0);

    const diskon = Math.max(Number(row.querySelector(".item-diskon").value || 0), 0);

    const subtotal = Math.max(qty * harga - diskon, 0);

    map.set(produk_id, {
      produk_id,

      qty,

      harga,

      diskon,

      subtotal,
    });
  });

  return [...map.values()].filter((item) => item.produk_id && item.qty > 0);
}

/* =========================
   SUBMIT
========================= */

async function handleSubmit() {
  if (isSubmitting) return;

  try {
    const items = getItemsPayload();

    console.log("UPDATE ITEMS:", items);

    if (items.length === 0) {
      return alert("Minimal harus ada 1 produk.");
    }

    const customerId = customerTomSelect?.getValue();

    if (!customerId) {
      return alert("Mohon pilih customer.");
    }

    isSubmitting = true;

    setLoading(true);

    /* CALCULATE */

    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);

    const ongkir = Number(getValue("#ongkir") || 0);

    const total = subtotal + ongkir;

    const bayar = Number(getValue("#bayar") || 0);

    const sisa = Math.max(total - bayar, 0);

    console.log({
      subtotal,
      ongkir,
      total,
      bayar,
      sisa,
    });

    /* PAYLOAD */

    const payload = {
      no_invoice: getValue("#noInvoice"),

      tanggal: getValue("#tanggal"),

      customer_id: customerId,

      sales_id: salesTomSelect?.getValue() || null,

      pembayaran: getValue("#pembayaran"),

      bank: getValue("#bank"),

      status_pengiriman: getValue("#status"),

      jatuh_tempo: getValue("#jatuhTempo") || null,

      keterangan: getValue("#keterangan") || "",

      subtotal,

      ongkir,

      total,

      bayar,

      sisa,

      status_pembayaran: sisa <= 0 ? "LUNAS" : "BELUM LUNAS",

      items,
    };

    /* UPDATE */

    const result = await updatePenjualan(state.currentId, payload);

    if (result.success) {
      alert("Transaksi berhasil diperbarui!");

      window.navigate("/penjualan");

      return;
    }

    alert(result.error || "Gagal update transaksi.");
  } catch (err) {
    console.error("UPDATE ERROR:", err);

    alert("Terjadi kesalahan sistem.");
  } finally {
    isSubmitting = false;

    setLoading(false);
  }
}

/* =========================
   HELPERS
========================= */

function createNativeOptions(el, data, labelField) {
  el.innerHTML = '<option value="">Pilih data</option>';

  data.forEach((item) => {
    const opt = document.createElement("option");

    opt.value = item.id;

    opt.textContent = item[labelField] || "-";

    el.appendChild(opt);
  });
}

function setValue(selector, value) {
  const el = document.querySelector(selector);

  if (el) {
    el.value = value || "";
  }
}

function getValue(selector) {
  return document.querySelector(selector)?.value;
}

function setText(selector, value) {
  const el = document.querySelector(selector);

  if (el) {
    el.textContent = value;
  }
}

function setLoading(isLoading) {
  const btn = document.querySelector("#btnSimpan");

  if (!btn) return;

  btn.disabled = isLoading;

  btn.textContent = isLoading ? "Menyimpan..." : "Update Transaksi";
}

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString("id-ID")}`;
}

function renderEmptyRow() {
  const tbody = document.querySelector("#itemBody");

  if (tbody) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td
          colspan="6"
          style="text-align:center"
        >
          Belum ada produk
        </td>
      </tr>
    `;
  }
}
