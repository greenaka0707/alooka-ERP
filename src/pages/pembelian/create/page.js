import html from "./page.html?raw";

import "./page.css";

import TomSelect from "tom-select";

import { getSuppliers, getProduk, createPembelian } from "../services/pembelianService";

/* =========================
   STATE
========================= */

const state = {
  suppliers: [],
  produk: [],
};

let supplierTomSelect = null;

let isSubmitting = false;

let isInitialized = false;

/* =========================
   RENDER
========================= */

export function renderCreatePembelianPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initCreatePembelianPage() {
  try {
    /* RESET PAGE */

    resetPage();

    /* LOAD MASTER */

    await loadMasterData();

    /* EVENTS */

    if (!isInitialized) {
      initGlobalEvents();

      isInitialized = true;
    }

    /* DEFAULT ROW */

    addItemRow();
  } catch (err) {
    console.error("INIT CREATE PEMBELIAN ERROR:", err);
  }
}

/* =========================
   RESET PAGE
========================= */

function resetPage() {
  destroyAllTomSelect();

  document.querySelector("#itemBody").innerHTML = "";

  initDefaultDate();

  generateNoPO();

  renderEmptyRow();

  setText("#subtotalText", formatRupiah(0));

  setText("#diskonText", formatRupiah(0));

  setText("#totalText", formatRupiah(0));

  setText("#sisaText", formatRupiah(0));

  setText("#statusLunasText", "BELUM LUNAS");
}

/* =========================
   DESTROY
========================= */

function destroyAllTomSelect() {
  supplierTomSelect?.destroy();

  supplierTomSelect = null;

  document.querySelectorAll(".produk-select").forEach((el) => {
    el.tomselect?.destroy();
  });
}

/* =========================
   LOAD MASTER
========================= */

async function loadMasterData() {
  try {
    const [suppliers, produk] = await Promise.all([getSuppliers(), getProduk()]);

    state.suppliers = suppliers || [];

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
  const supplierEl = document.querySelector("#supplier");

  /* DESTROY OLD */

  supplierTomSelect?.destroy();

  /* SUPPLIER */

  if (supplierEl) {
    createNativeOptions(supplierEl, state.suppliers, "nama_supplier");

    supplierTomSelect = new TomSelect(supplierEl, {
      placeholder: "Cari supplier...",

      create: false,
    });
  }
}

/* =========================
   ITEM ROW
========================= */

function addItemRow() {
  const tbody = document.querySelector("#itemBody");

  if (!tbody) return;

  tbody.querySelector(".empty-row")?.remove();

  const tr = document.createElement("tr");

  const rowId = "row-" + Math.random().toString(36).slice(2);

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
        value="1"
        min="1"
      />
    </td>

    <td>
      <input
        type="number"
        class="input item-harga"
        value="0"
        min="0"
      />
    </td>

    <td>
      <input
        type="number"
        class="input item-diskon"
        value="0"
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

  initRowLogic(tr);
}

/* =========================
   ROW LOGIC
========================= */

function initRowLogic(row) {
  const selectEl = row.querySelector(".produk-select");

  createNativeOptions(selectEl, state.produk, "nama_produk");

  const tom = new TomSelect(selectEl, {
    placeholder: "Cari produk...",

    onChange: (id) => {
      const prod = state.produk.find((p) => String(p.id) === String(id));

      if (prod) {
        row.querySelector(".item-harga").value = prod.harga_beli || 0;

        calculateAll();
      }
    },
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

    row.remove();

    if (!document.querySelector("#itemBody tr")) {
      renderEmptyRow();
    }

    calculateAll();
  };
}

/* =========================
   ITEMS PAYLOAD
========================= */

function getItemsPayload() {
  const rows = [...document.querySelectorAll("#itemBody tr:not(.empty-row)")];

  const map = new Map();

  rows.forEach((row) => {
    const qty = Math.max(Number(row.querySelector(".item-qty").value || 0), 0);

    const harga = Math.max(Number(row.querySelector(".item-harga").value || 0), 0);

    const diskon = Math.max(Number(row.querySelector(".item-diskon").value || 0), 0);

    const subtotal = Math.max(qty * harga - diskon, 0);

    const subtotalEl = row.querySelector(".subtotal-text");

    if (subtotalEl) {
      subtotalEl.textContent = formatRupiah(subtotal);
    }

    const tom = row.querySelector(".produk-select")?.tomselect;

    const produk_id = tom?.getValue();

    if (!produk_id) return;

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
   CALCULATE
========================= */

function calculateAll() {
  const items = getItemsPayload();

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.harga, 0);

  const totalDiskon = items.reduce((sum, item) => sum + item.diskon, 0);

  const ongkir = Number(getValue("#ongkir") || 0);

  const bayar = Number(getValue("#bayar") || 0);

  const total = subtotal - totalDiskon + ongkir;

  const sisa = Math.max(total - bayar, 0);

  /* UPDATE UI */

  setText("#subtotalText", formatRupiah(subtotal));

  setText("#diskonText", formatRupiah(totalDiskon));

  setText("#totalText", formatRupiah(total));

  setText("#sisaText", formatRupiah(sisa));

  const statusEl = document.querySelector("#statusLunasText");

  if (statusEl) {
    const isLunas = sisa <= 0;

    statusEl.textContent = isLunas ? "LUNAS" : "BELUM LUNAS";

    statusEl.className = `
      status-bayar
      ${isLunas ? "lunas" : "pending"}
    `;
  }
}

/* =========================
   EVENTS
========================= */

function initGlobalEvents() {
  const btnTambah = document.querySelector("#btnTambahItem");

  const btnSimpan = document.querySelector("#btnSimpan");

  /* ADD ITEM */

  if (btnTambah) {
    btnTambah.onclick = () => {
      addItemRow();
    };
  }

  /* SUBMIT */

  if (btnSimpan) {
    btnSimpan.onclick = () => {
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
   SUBMIT
========================= */

async function handleSubmit() {
  if (isSubmitting) return;

  const items = getItemsPayload();

  const supplierId = supplierTomSelect?.getValue();

  if (!supplierId || items.length === 0) {
    return alert("Mohon lengkapi data Supplier dan minimal 1 Produk.");
  }

  try {
    isSubmitting = true;

    setLoading(true);

    /* CALCULATE */

    const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);

    const ongkir = Number(getValue("#ongkir") || 0);

    const total = subtotal + ongkir;

    const bayar = Number(getValue("#bayar") || 0);

    const sisa = Math.max(total - bayar, 0);

    /* PAYLOAD */

    const payload = {
      no_po: getValue("#noPO"),

      tanggal: getValue("#tanggal"),

      supplier_id: supplierId,

      pembayaran: getValue("#pembayaran"),

      bank: getValue("#bank"),

      status_pembelian: getValue("#status"),

      jatuh_tempo: getValue("#jatuhTempo") || null,

      keterangan: getValue("#keterangan") || "",

      subtotal,

      ongkir,

      total,

      bayar,

      sisa,

      status: "Pending",

      status_pembayaran: sisa <= 0 ? "LUNAS" : "BELUM LUNAS",

      items,
    };

    console.log("CREATE PAYLOAD:", payload);

    /* CREATE */

    const result = await createPembelian(payload);

    console.log("CREATE RESULT:", result);

    /* SUCCESS */

    if (result?.success) {
      alert("Pembelian berhasil disimpan!");

      window.navigate("/pembelian");

      return;
    }

    /* ERROR */

    if (result?.error?.includes("unique")) {
      alert("Nomor PO sudah digunakan.");

      return;
    }

    alert(result?.error || "Gagal menyimpan data.");
  } catch (err) {
    console.error("SUBMIT ERROR:", err);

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

function initDefaultDate() {
  const el = document.querySelector("#tanggal");

  if (el) {
    el.value = new Date().toISOString().split("T")[0];
  }
}

function generateNoPO() {
  const now = new Date();

  const y = now.getFullYear();

  const m = String(now.getMonth() + 1).padStart(2, "0");

  const d = String(now.getDate()).padStart(2, "0");

  const h = String(now.getHours()).padStart(2, "0");

  const min = String(now.getMinutes()).padStart(2, "0");

  const s = String(now.getSeconds()).padStart(2, "0");

  const ms = String(now.getMilliseconds()).padStart(3, "0");

  const po = `PO-${y}${m}${d}-${h}${min}${s}${ms}`;

  const input = document.querySelector("#noPO");

  if (input) {
    input.value = po;
  }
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

function getValue(selector) {
  return document.querySelector(selector)?.value;
}

function setText(selector, val) {
  const el = document.querySelector(selector);

  if (el) {
    el.textContent = val;
  }
}

function setLoading(isLoading) {
  const btn = document.querySelector("#btnSimpan");

  if (!btn) return;

  btn.disabled = isLoading;

  btn.textContent = isLoading ? "Menyimpan..." : "Simpan";
}

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString("id-ID")}`;
}
