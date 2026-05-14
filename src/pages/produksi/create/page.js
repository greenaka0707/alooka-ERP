import html from "./page.html?raw";

import "./page.css";

import TomSelect from "tom-select";

import "tom-select/dist/css/tom-select.css";

import { createProduksi, generateNoProduksi, getProduk } from "../services/produksiService";

/* =========================
   STATE
========================= */

const state = {
  produkList: [],

  bahan: [],
};

/* =========================
   DOM
========================= */

const dom = {};

/* =========================
   RENDER
========================= */

export function renderCreateProduksiPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initCreateProduksiPage() {
  initDom();

  initDefault();

  bindEvents();

  await loadProduk();

  renderBahanTable();

  updateSummary();
}

/* =========================
   DOM INIT
========================= */

function initDom() {
  dom.tanggal = document.querySelector("#tanggal");

  dom.noProduksi = document.querySelector("#noProduksi");

  dom.produkHasil = document.querySelector("#produkHasil");

  dom.qtyTarget = document.querySelector("#qtyTarget");

  dom.yield = document.querySelector("#yield");

  dom.biayaJasa = document.querySelector("#biayaJasa");

  dom.estimasiHasil = document.querySelector("#estimasiHasil");

  dom.estimasiHpp = document.querySelector("#estimasiHpp");

  dom.keterangan = document.querySelector("#keterangan");

  dom.bahanTableBody = document.querySelector("#bahanTableBody");

  dom.totalBahan = document.querySelector("#totalBahan");

  dom.totalQty = document.querySelector("#totalQty");

  dom.summaryHasil = document.querySelector("#summaryHasil");

  dom.summaryBiayaJasa = document.querySelector("#summaryBiayaJasa");

  dom.totalHpp = document.querySelector("#totalHpp");

  dom.btnTambahBahan = document.querySelector("#btnTambahBahan");

  dom.btnSimpan = document.querySelector("#btnSimpan");
}

/* =========================
   DEFAULT
========================= */

function initDefault() {
  dom.tanggal.value = new Date().toISOString().split("T")[0];

  dom.noProduksi.value = generateNoProduksi();
}

/* =========================
   LOAD PRODUK
========================= */

async function loadProduk() {
  try {
    const produk = await getProduk();

    state.produkList = produk || [];

    renderProdukOptions();
  } catch (err) {
    console.error("LOAD PRODUK ERROR:", err);
  }
}

/* =========================
   PRODUK OPTION
========================= */

function renderProdukOptions() {
  if (!dom.produkHasil) return;

  dom.produkHasil.innerHTML = `
    <option value="">
      Pilih Produk
    </option>

    ${state.produkList
      .map(
        (item) => `
        <option value="${item.id}">
          ${item.nama_produk}
        </option>
      `,
      )
      .join("")}
  `;

  initProdukHasilSelect();
}

/* =========================
   TOM SELECT
========================= */

function initProdukHasilSelect() {
  if (dom.produkHasil.tomselect) {
    dom.produkHasil.tomselect.destroy();
  }

  new TomSelect("#produkHasil", {
    create: false,

    maxOptions: 500,

    placeholder: "Cari produk hasil...",

    sortField: {
      field: "text",

      direction: "asc",
    },

    dropdownParent: "body",
  });
}

function initBahanSelect() {
  document.querySelectorAll(".bahan-produk").forEach((select) => {
    if (select.tomselect) {
      select.tomselect.destroy();
    }

    new TomSelect(select, {
      create: false,

      maxOptions: 500,

      placeholder: "Cari bahan...",

      sortField: {
        field: "text",

        direction: "asc",
      },

      dropdownParent: "body",
    });
  });
}

/* =========================
   BAHAN TABLE
========================= */

function renderBahanTable() {
  if (!dom.bahanTableBody) return;

  /* EMPTY */

  if (state.bahan.length === 0) {
    dom.bahanTableBody.innerHTML = `
      <tr>
        <td
          colspan="6"
          class="empty-cell"
        >
          Belum ada bahan
        </td>
      </tr>
    `;

    return;
  }

  dom.bahanTableBody.innerHTML = state.bahan
    .map(
      (item, index) => `
        <tr>
          <!-- PRODUK -->

          <td>
            <select
              class="
                table-select
                bahan-produk
              "
              data-index="${index}"
            >
              <option value="">
                Pilih Produk
              </option>

              ${state.produkList
                .map(
                  (produk) => `
                  <option
                    value="${produk.id}"
                    ${produk.id == item.produk_id ? "selected" : ""}
                  >
                    ${produk.nama_produk}
                  </option>
                `,
                )
                .join("")}
            </select>
          </td>

          <!-- STOK -->

          <td>
            ${Number(item.stok || 0).toLocaleString("id-ID")} kg
          </td>

          <!-- QTY -->

          <td>
            <input
              type="number"
              class="
                table-input
                bahan-qty
              "
              data-index="${index}"
              value="${item.qty || ""}"
              placeholder="0"
            />
          </td>

          <!-- HPP -->

          <td>
            Rp ${Number(item.hpp || 0).toLocaleString("id-ID")}
          </td>

          <!-- SUBTOTAL -->

          <td>
            Rp ${Number(item.subtotal || 0).toLocaleString("id-ID")}
          </td>

          <!-- ACTION -->

          <td>
            <button
              type="button"
              class="
                btn-remove
                remove-bahan
              "
              data-index="${index}"
            >
              ×
            </button>
          </td>
        </tr>
      `,
    )
    .join("");

  initBahanSelect();
}

/* =========================
   SUMMARY
========================= */

function updateSummary() {
  const totalBahan = state.bahan.length;

  const totalQty = state.bahan.reduce((total, item) => total + Number(item.qty || 0), 0);

  const biayaJasa = Number(dom.biayaJasa?.value || 0);

  const totalBahanHpp = state.bahan.reduce((total, item) => total + Number(item.subtotal || 0), 0);

  const totalHpp = totalBahanHpp + biayaJasa;

  const qtyTarget = Number(dom.qtyTarget?.value || 0);

  const yieldValue = Number(dom.yield?.value || 0);

  const estimasi = (qtyTarget * yieldValue) / 100;

  /* FIX DI SINI */
  const hppPerKg = estimasi > 0 ? totalHpp / estimasi : 0;

  dom.totalBahan.innerHTML = `
    ${totalBahan} item
  `;

  dom.totalQty.innerHTML = `
    ${totalQty.toLocaleString("id-ID")} kg
  `;

  dom.summaryHasil.innerHTML = `
    ${estimasi.toLocaleString("id-ID")} kg
  `;

  dom.summaryBiayaJasa.innerHTML = `
    Rp ${biayaJasa.toLocaleString("id-ID")}
  `;

  dom.estimasiHasil.value = `
    ${estimasi.toLocaleString("id-ID")} kg
  `;

  dom.totalHpp.innerHTML = `
    Rp ${totalHpp.toLocaleString("id-ID")}
  `;

  dom.estimasiHpp.value = `
    Rp ${Math.round(hppPerKg).toLocaleString("id-ID")} / kg
  `;
}

/* =========================
   ADD BAHAN
========================= */

function addBahan() {
  state.bahan.push({
    produk_id: "",

    stok: 0,

    qty: 0,

    hpp: 0,

    subtotal: 0,
  });

  renderBahanTable();
}

/* =========================
   REMOVE BAHAN
========================= */

function removeBahan(index) {
  state.bahan.splice(index, 1);

  renderBahanTable();

  updateSummary();
}

/* =========================
   UPDATE BAHAN
========================= */

function updateBahan(index, field, value) {
  if (!state.bahan[index]) return;

  state.bahan[index][field] = value;

  /* PRODUK */

  if (field === "produk_id") {
    const produk = state.produkList.find((p) => p.id == value);

    state.bahan[index].hpp = Number(produk?.hpp_avg || 0);

    state.bahan[index].stok = Number(produk?.stok || 0);

    /* PRODUK CHANGE
       perlu rerender */
    renderBahanTable();

    updateSummary();

    return;
  }

  /* QTY */

  const qty = Number(state.bahan[index].qty || 0);

  const hpp = Number(state.bahan[index].hpp || 0);

  state.bahan[index].subtotal = qty * hpp;

  /* UPDATE CELL */

  const row = dom.bahanTableBody.querySelectorAll("tr")[index];

  if (row) {
    row.children[4].innerHTML = `
      Rp ${Number(state.bahan[index].subtotal || 0).toLocaleString("id-ID")}
    `;
  }

  updateSummary();
}

/* =========================
   SAVE
========================= */

async function saveProduksi() {
  try {
    /* VALIDASI */

    if (!dom.produkHasil.value) {
      alert("Produk hasil wajib dipilih");

      return;
    }

    if (state.bahan.length === 0) {
      alert("Bahan produksi kosong");

      return;
    }

    const qtyTarget = Number(dom.qtyTarget.value || 0);

    if (qtyTarget <= 0) {
      alert("Target produksi wajib diisi");

      return;
    }

    /* VALIDASI STOK */

    const overStock = state.bahan.find((item) => Number(item.qty || 0) > Number(item.stok || 0));

    if (overStock) {
      alert("Qty bahan melebihi stok");

      return;
    }

    /* PAYLOAD */

    const payload = {
      no_produksi: dom.noProduksi.value,

      tanggal: dom.tanggal.value,

      produk_hasil_id: dom.produkHasil.value,

      qty_target: qtyTarget,

      qty_hasil: 0,

      yield_percentage: Number(dom.yield.value || 0),

      biaya_jasa: Number(dom.biayaJasa.value || 0),

      status: "Pending Kirim",

      keterangan: dom.keterangan.value,

      bahan: state.bahan,
    };

    /* SAVE */

    dom.btnSimpan.disabled = true;

    dom.btnSimpan.innerHTML = "Menyimpan...";

    const result = await createProduksi(payload);

    if (!result.success) {
      throw new Error(result.error);
    }

    alert("Produksi berhasil dibuat");

    window.navigate("/produksi");
  } catch (err) {
    console.error("SAVE PRODUKSI ERROR:", err);

    alert(err.message || "Gagal menyimpan produksi");
  } finally {
    dom.btnSimpan.disabled = false;

    dom.btnSimpan.innerHTML = "Simpan Produksi";
  }
}

/* =========================
   EVENTS
========================= */

function bindEvents() {
  /* ADD */

  dom.btnTambahBahan?.addEventListener("click", addBahan);

  /* SUMMARY */

  dom.qtyTarget?.addEventListener("input", updateSummary);

  dom.yield?.addEventListener("input", updateSummary);

  dom.biayaJasa?.addEventListener("input", updateSummary);

  /* TABLE CHANGE */

  dom.bahanTableBody?.addEventListener("change", (e) => {
    const index = Number(e.target.dataset.index);

    if (e.target.classList.contains("bahan-produk")) {
      updateBahan(index, "produk_id", e.target.value);
    }
  });

  /* TABLE INPUT */

  dom.bahanTableBody?.addEventListener("input", (e) => {
    const index = Number(e.target.dataset.index);

    if (e.target.classList.contains("bahan-qty")) {
      updateBahan(index, "qty", Number(e.target.value || 0));
    }
  });

  /* REMOVE */

  dom.bahanTableBody?.addEventListener("click", (e) => {
    const btn = e.target.closest(".remove-bahan");

    if (!btn) return;

    removeBahan(Number(btn.dataset.index));
  });

  /* SAVE */

  dom.btnSimpan?.addEventListener("click", saveProduksi);
}
