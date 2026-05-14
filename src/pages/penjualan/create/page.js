import html from "./page.html?raw";

import "./page.css";

import TomSelect from "tom-select";

import "tom-select/dist/css/tom-select.css";

import { getCustomers, getSales, getProduk, createPenjualan } from "../services/penjualanService";

/* =========================
   STATE
========================= */

const state = {
  customers: [],
  sales: [],
  produk: [],
};

let customerTomSelect = null;

let salesTomSelect = null;

let isSubmitting = false;

/* =========================
   RENDER
========================= */

export function renderCreatePenjualanPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initCreatePenjualanPage() {
  try {
    // 1. Bersihkan sisa-sisa dari halaman sebelumnya (Penting untuk SPA)
    resetPage();

    // 2. Tampilkan loading overlay jika ada, atau disable tombol utama
    setLoading(true);

    // 3. Load data master (Customer, Sales, Produk)
    // Gunakan try-catch internal di loadMasterData agar jika satu gagal, yang lain tetap tampil
    await loadMasterData();

    // 4. Inisialisasi Event Global
    // Pastikan listener hanya dipasang pada elemen yang sudah dirender di DOM
    initGlobalEvents();

    // 5. Tambahkan baris pertama secara otomatis
    if (state.produk.length > 0) {
      addItemRow();
    } else {
      console.warn("Daftar produk kosong, baris tidak dapat diinisialisasi.");
      // Tampilkan notifikasi ke user jika perlu
    }
  } catch (err) {
    console.error("INIT CREATE PENJUALAN ERROR:", err);
    alert("Gagal memuat halaman. Silakan refresh atau hubungi admin.");
  } finally {
    setLoading(false);
  }
}

/* =========================
   RESET PAGE
========================= */

function resetPage() {
  // 1. Matikan semua instance TomSelect untuk mencegah memory leak
  destroyAllTomSelect();

  // 2. Kosongkan area tabel produk
  const tbody = document.querySelector("#itemBody");
  if (tbody) tbody.innerHTML = "";

  // 3. Reset input statis yang sering tertinggal di SPA
  const staticInputs = ["#ongkir", "#bayar", "#keterangan", "#pembayaran", "#bank", "#status"];
  staticInputs.forEach((selector) => {
    const el = document.querySelector(selector);
    if (el) {
      // Set ke value default atau kosong
      if (el.tagName === "SELECT") el.selectedIndex = 0;
      else el.value = el.defaultValue || (el.type === "number" ? 0 : "");
    }
  });

  // 4. Inisialisasi ulang data default
  initDefaultDate();
  generateNoInvoice();
  renderEmptyRow();

  // 5. Reset tampilan kalkulasi (UI Only)
  const resetValues = {
    "#subtotalText": 0,
    "#diskonText": 0,
    "#totalText": 0,
    "#sisaText": 0,
  };

  for (const [id, val] of Object.entries(resetValues)) {
    setText(id, formatRupiah(val));
  }

  // 6. Reset label status lunas
  const statusEl = document.querySelector("#statusLunasText");
  if (statusEl) {
    statusEl.textContent = "Belum Lunas";
    statusEl.className = "status-bayar pending"; // Kembalikan class ke default
  }

  // 7. Reset Internal State (Jika ada variabel state di luar fungsi ini)
  // state.items = [];
}

/* =========================
   DESTROY
========================= */

function destroyAllTomSelect() {
  // 1. Destroy instance global (Customer & Sales)
  if (customerTomSelect) {
    customerTomSelect.destroy();
    customerTomSelect = null;
  }

  if (salesTomSelect) {
    salesTomSelect.destroy();
    salesTomSelect = null;
  }

  // 2. Destroy semua instance produk di dalam tabel
  // Kita gunakan pendekatan yang lebih aman untuk memastikan instance benar-benar hilang
  document.querySelectorAll(".produk-select").forEach((el) => {
    if (el.tomselect) {
      el.tomselect.destroy();
      // Menghapus referensi agar tidak diproses ulang oleh initRowLogic
      delete el.tomselect;
    }
  });

  /**
   * 3. CRITICAL SPA FIX: Clean up orphaned portals
   * Karena kita menggunakan dropdownParent: 'body', TomSelect memindahkan
   * dropdown ke luar #app. Kita harus menyapu bersih sisa-sisa dropdown
   * agar tidak menumpuk di dasar <body> setiap kali pindah halaman.
   */
  document.querySelectorAll("body > .ts-dropdown").forEach((el) => el.remove());
}

/* =========================
   LOAD MASTER
========================= */

async function loadMasterData() {
  try {
    const [customersResult, salesResult, produkResult] = await Promise.allSettled([getCustomers(), getSales(), getProduk()]);

    const customers = customersResult.status === "fulfilled" ? customersResult.value || [] : [];

    const sales = salesResult.status === "fulfilled" ? salesResult.value || [] : [];

    const produk = produkResult.status === "fulfilled" ? produkResult.value || [] : [];
    console.log("CUSTOMERS RAW", customersResult.value);

    console.log("SALES RAW", salesResult.value);

    console.log("PRODUK RAW", produkResult.value);

    if (customersResult.status === "rejected") {
      console.error("GET CUSTOMERS FAILED:", customersResult.reason);
    }

    if (salesResult.status === "rejected") {
      console.error("GET SALES FAILED:", salesResult.reason);
    }

    if (produkResult.status === "rejected") {
      console.error("GET PRODUK FAILED:", produkResult.reason);
    }

    console.log("PENJUALAN MASTER DATA", {
      customers,
      sales,
      produk,
    });

    state.customers = customers || [];
    state.sales = sales || [];
    state.produk = produk || [];

    await initDropdowns();
  } catch (err) {
    console.error("LOAD MASTER ERROR:", err);
  }
}

/* =========================
   DROPDOWNS
========================= */

async function initDropdowns() {
  const custEl = document.querySelector("#customer");

  const salesEl = document.querySelector("#sales");

  if (!custEl || !salesEl) {
    console.warn("TomSelect init: select element tidak ditemukan", { custEl, salesEl });

    return;
  }

  if (!state.customers.length) {
    console.warn("TomSelect init: tidak ada data customer", state.customers);
  }

  if (!state.sales.length) {
    console.warn("TomSelect init: tidak ada data sales", state.sales);
  }

  /* DESTROY OLD */

  customerTomSelect?.destroy();

  salesTomSelect?.destroy();

  customerTomSelect = null;

  salesTomSelect = null;

  /* CUSTOMER */

  custEl.tomselect?.destroy();

  custEl.innerHTML = "";

  createNativeOptions(custEl, state.customers, "nama_customer");

  await new Promise((resolve) => requestAnimationFrame(resolve));

  customerTomSelect = new TomSelect(custEl, {
    valueField: "value",

    labelField: "text",

    searchField: "text",

    placeholder: "Cari customer...",

    allowEmptyOption: true,

    create: false,
  });

  /* SALES */

  salesEl.tomselect?.destroy();

  salesEl.innerHTML = "";

  createNativeOptions(salesEl, state.sales, "nama_sales");

  await new Promise((resolve) => requestAnimationFrame(resolve));

  salesTomSelect = new TomSelect(salesEl, {
    valueField: "value",

    labelField: "text",

    searchField: "text",

    placeholder: "Cari sales...",

    allowEmptyOption: true,

    create: false,
  });
}

function createNativeOptions(el, data, labelField) {
  if (!el) return;

  el.innerHTML = '<option value=""></option>';

  data.forEach((item) => {
    const opt = document.createElement("option");

    opt.value = item.id;

    opt.textContent = item[labelField] || "-";

    el.appendChild(opt);
  });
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
      <select class="produk-select produk-dropdown"></select>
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

    <td class="col-delete">
      <button
        type="button"
        class="btn-delete-item"
        aria-label="Hapus produk"
      >
        🗑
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

  if (!selectEl) {
    console.warn("Produk select tidak ditemukan di row", row);

    return;
  }

  if (!state.produk.length) {
    console.warn("TomSelect produk init: tidak ada data produk", state.produk);
  }

  /* RESET */

  selectEl.tomselect?.destroy();

  selectEl.innerHTML = "";

  /* CREATE OPTIONS */

  createNativeOptions(selectEl, state.produk, "nama_produk");

  /* INIT TOMSELECT - FINAL PRODUCTION READY */
  const tom = new TomSelect(selectEl, {
    placeholder: "Cari produk...",
    allowEmptyOption: true,
    create: false,

    onChange: (id) => {
      // Logic duplikasi: Mengecek semua select produk di tabel
      const allSelected = [...document.querySelectorAll(".produk-select")].map((el) => el.tomselect?.getValue()).filter(Boolean);

      const duplicate = allSelected.filter((v) => v === id).length > 1;

      if (duplicate) {
        alert("Produk ini sudah ditambahkan ke daftar.");
        tom.clear();
        return;
      }

      // Cari data produk dari state master data
      const prod = state.produk.find((p) => String(p.id) === String(id));

      if (prod) {
        const hargaInput = row.querySelector(".item-harga");
        const qtyInput = row.querySelector(".item-qty");

        // Set harga otomatis saat produk dipilih
        if (hargaInput) {
          hargaInput.value = prod.harga_jual || 0;
        }

        // UX: Langsung fokus ke Qty agar user bisa cepat mengetik jumlah
        if (qtyInput) {
          // Delay sedikit agar transisi focus tidak terganggu proses render TomSelect
          setTimeout(() => {
            qtyInput.focus();
            qtyInput.select();
          }, 10);
        }

        // Update total keseluruhan
        calculateAll();
      }
    },
  });

  /* INPUT EVENTS */

  row.querySelectorAll("input").forEach((input) => {
    input.oninput = () => {
      if (input.classList.contains("item-qty")) {
        sanitizeNumberInput(input, 1);
      } else if (input.classList.contains("item-harga") || input.classList.contains("item-diskon")) {
        sanitizeNumberInput(input, 0);
      }

      calculateAll();
    };
  });

  /* DELETE */

  row.querySelector(".btn-delete-item").onclick = () => {
    const rows = [...document.querySelectorAll("#itemBody tr")].filter((item) => !item.classList.contains("empty-row"));

    if (rows.length > 1) {
      row.querySelector(".produk-select")?.tomselect?.destroy();

      tom.destroy();

      row.remove();
    } else {
      resetRow(row);
    }

    if (!document.querySelector("#itemBody tr:not(.empty-row)")) {
      renderEmptyRow();
    }

    calculateAll();
  };
}

/* =========================
   ITEMS PAYLOAD
========================= */

function getItemsPayload() {
  const rows = [...document.querySelectorAll("#itemBody tr")].filter((row) => {
    return !row.classList.contains("empty-row") && row.querySelector(".produk-select");
  });

  const map = new Map();

  rows.forEach((row) => {
    const qty = Math.max(Number(row.querySelector(".item-qty")?.value || 0), 0);

    const harga = Math.max(Number(row.querySelector(".item-harga")?.value || 0), 0);

    const diskon = Math.max(Number(row.querySelector(".item-diskon")?.value || 0), 0);

    const subtotal = Math.max(qty * harga - diskon, 0);

    /* UPDATE UI */

    const subtotalEl = row.querySelector(".subtotal-text");

    if (subtotalEl) {
      subtotalEl.textContent = formatRupiah(subtotal);
    }

    const tom = row.querySelector(".produk-select")?.tomselect;

    const produk_id = tom?.getValue();

    if (!produk_id) return;

    /* PREVENT DUPLICATE PRODUK */

    if (map.has(produk_id)) {
      return;
    }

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

function resetRow(row) {
  const tom = row.querySelector(".produk-select")?.tomselect;

  if (tom) {
    tom.clear();
  }

  const qtyInput = row.querySelector(".item-qty");
  const hargaInput = row.querySelector(".item-harga");
  const diskonInput = row.querySelector(".item-diskon");
  const subtotalEl = row.querySelector(".subtotal-text");

  if (qtyInput) {
    qtyInput.value = 1;
  }

  if (hargaInput) {
    hargaInput.value = 0;
  }

  if (diskonInput) {
    diskonInput.value = 0;
  }

  if (subtotalEl) {
    subtotalEl.textContent = formatRupiah(0);
  }
}

function sanitizeNumberInput(input, min = 0) {
  const value = Number(input.value);

  if (Number.isNaN(value)) {
    input.value = min;
    return;
  }

  input.value = Math.max(min, value);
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

    statusEl.textContent = isLunas ? "Lunas" : "Belum Lunas";

    statusEl.className = `status-bayar ${isLunas ? "lunas" : "pending"}`;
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
   SUBMIT
========================= */

async function handleSubmit() {
  if (isSubmitting) return;

  const items = getItemsPayload();

  const customerId = customerTomSelect?.getValue();

  if (!customerId || items.length === 0) {
    return alert("Mohon lengkapi data Customer dan minimal 1 Produk.");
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
      no_invoice: getValue("#noInvoice"),

      tanggal: getValue("#tanggal"),

      customer_id: customerId,

      sales_id: salesTomSelect?.getValue() || null,

      pembayaran: getValue("#pembayaran"),

      bank: getValue("#bank"),

      status_order: getValue("#status"),

      jatuh_tempo: getValue("#jatuhTempo") || null,

      keterangan: getValue("#keterangan") || "",

      subtotal,

      ongkir,

      total,

      bayar,

      sisa,

      status: sisa <= 0 ? "LUNAS" : "BELUM LUNAS",

      items,
    };

    console.log("CREATE PAYLOAD:", payload);

    /* CREATE */

    const result = await createPenjualan(payload);

    console.log("CREATE RESULT:", result);

    /* SUCCESS */

    if (result?.success) {
      alert("Penjualan berhasil disimpan!");

      window.navigate("/penjualan");

      return;
    }

    /* ERROR */

    if (result?.error?.includes("unique")) {
      alert("Nomor invoice sudah digunakan.");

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
function initDefaultDate() {
  const el = document.querySelector("#tanggal");

  if (el) {
    el.value = new Date().toISOString().split("T")[0];
  }
}

function generateNoInvoice() {
  const now = new Date();

  const y = now.getFullYear();

  const m = String(now.getMonth() + 1).padStart(2, "0");

  const d = String(now.getDate()).padStart(2, "0");

  const h = String(now.getHours()).padStart(2, "0");

  const min = String(now.getMinutes()).padStart(2, "0");

  const s = String(now.getSeconds()).padStart(2, "0");

  const ms = String(now.getMilliseconds()).padStart(3, "0");

  const invoice = `INV-${y}${m}${d}-${h}${min}${s}${ms}`;

  const input = document.querySelector("#noInvoice");

  if (input) {
    input.value = invoice;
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
