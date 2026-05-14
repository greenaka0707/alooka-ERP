import html from "./page.html?raw";

import "./page.css";

import { getDetailProduksi, updateStatusProduksi } from "../services/produksiService";

import { supabase } from "../../../services/supabase";

/* =========================
   STATE
========================= */

const state = {
  produksi: null,
};

/* =========================
   DOM
========================= */

const dom = {};

/* =========================
   RENDER
========================= */

export function renderHasilProduksiPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initHasilProduksiPage(id) {
  initDom();

  initDefault();

  bindEvents(id);

  await loadData(id);
}

/* =========================
   DOM INIT
========================= */

function initDom() {
  dom.produksiText = document.querySelector("#produksiText");

  dom.produkText = document.querySelector("#produkText");

  dom.targetText = document.querySelector("#targetText");

  dom.hasilText = document.querySelector("#hasilText");

  dom.sisaText = document.querySelector("#sisaText");

  dom.statusText = document.querySelector("#statusText");

  dom.progressLabel = document.querySelector("#progressLabel");

  dom.progressPercent = document.querySelector("#progressPercent");

  dom.progressFill = document.querySelector("#progressFill");

  dom.progressStatus = document.querySelector("#progressStatus");

  dom.tanggal = document.querySelector("#tanggal");

  dom.qtyHasil = document.querySelector("#qtyHasil");

  dom.keterangan = document.querySelector("#keterangan");

  dom.btnSimpan = document.querySelector("#btnSimpan");

  dom.hasilBody = document.querySelector("#hasilBody");
}

/* =========================
   DEFAULT
========================= */

function initDefault() {
  dom.tanggal.value = new Date().toISOString().split("T")[0];
}

/* =========================
   LOAD
========================= */

async function loadData(id) {
  try {
    const data = await getDetailProduksi(id);

    if (!data) {
      throw new Error("Produksi tidak ditemukan");
    }

    state.produksi = data;

    renderDetail();
  } catch (err) {
    console.error("LOAD ERROR:", err);

    alert("Gagal memuat produksi");
  }
}

/* =========================
   RENDER
========================= */

function renderDetail() {
  const data = state.produksi;

  if (!data) return;

  const target = Number(data.qty_target || 0);

  const hasil = Number(data.qty_hasil || 0);

  const sisa = Math.max(target - hasil, 0);

  const progress = data.progress || 0;

  /* INFO */

  dom.produksiText.innerHTML = `
    ${data.no_produksi || "-"}
  `;

  dom.produkText.innerHTML = `
    ${data.produk?.nama_produk || "-"}
  `;

  dom.targetText.innerHTML = `
    ${target.toLocaleString("id-ID")} kg
  `;

  dom.hasilText.innerHTML = `
    ${hasil.toLocaleString("id-ID")} kg
  `;

  dom.sisaText.innerHTML = `
    ${sisa.toLocaleString("id-ID")} kg
  `;

  dom.statusText.innerHTML = `
    <span
      class="
        status-badge
        ${getStatusClass(data.status)}
      "
    >
      ${data.status || "-"}
    </span>
  `;

  /* PROGRESS */

  dom.progressLabel.innerHTML = `
    ${hasil.toLocaleString("id-ID")}
    /
    ${target.toLocaleString("id-ID")} kg
  `;

  dom.progressPercent.innerHTML = `
    ${progress}%
  `;

  dom.progressFill.style.width = `
    ${progress}%
  `;

  dom.progressStatus.innerHTML = getProgressLabel(data.status);

  /* HISTORY */

  renderHistory();
}

/* =========================
   HISTORY
========================= */

function renderHistory() {
  const hasil = state.produksi?.produksi_hasil || [];

  if (!hasil.length) {
    dom.hasilBody.innerHTML = `
      <tr>
        <td
          colspan="3"
          class="empty-cell"
        >
          Belum ada hasil produksi
        </td>
      </tr>
    `;

    return;
  }

  dom.hasilBody.innerHTML = hasil
    .map((item) => {
      return `
        <tr>
          <td>
            ${item.tanggal ? new Date(item.tanggal).toLocaleDateString("id-ID") : "-"}
          </td>

          <td>
            ${Number(item.qty_hasil || 0).toLocaleString("id-ID")} kg
          </td>

          <td>
            ${item.keterangan || "-"}
          </td>
        </tr>
      `;
    })
    .join("");
}

/* =========================
   SAVE
========================= */

async function saveHasil(id) {
  try {
    const qtyInput = Number(dom.qtyHasil.value || 0);

    if (qtyInput <= 0) {
      alert("Qty hasil harus lebih dari 0");

      return;
    }

    const target = Number(state.produksi?.qty_target || 0);

    const hasilSaatIni = Number(state.produksi?.qty_hasil || 0);

    const totalHasil = hasilSaatIni + qtyInput;

    /* VALIDASI */

    if (totalHasil > target) {
      alert("Qty hasil melebihi target produksi");

      return;
    }

    dom.btnSimpan.disabled = true;

    dom.btnSimpan.innerHTML = "Menyimpan...";

    /* INSERT HISTORY */

    const { error: hasilError } = await supabase.from("produksi_hasil").insert([
      {
        produksi_id: id,

        tanggal: dom.tanggal.value,

        qty_hasil: qtyInput,

        keterangan: dom.keterangan.value,
      },
    ]);

    if (hasilError) {
      throw hasilError;
    }

    /* STATUS */

    let status = "Parsial";

    if (totalHasil >= target) {
      status = "Selesai";
    }

    if (totalHasil <= 0) {
      status = "Dikirim";
    }

    /* UPDATE HEADER */

    const { error: updateError } = await supabase
      .from("produksi")
      .update({
        qty_hasil: totalHasil,

        status,

        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      throw updateError;
    }

    /* UPDATE STATUS */

    await updateStatusProduksi(id, status);

    alert("Hasil produksi berhasil disimpan");

    dom.qtyHasil.value = "";

    dom.keterangan.value = "";

    await loadData(id);
  } catch (err) {
    console.error("SAVE HASIL ERROR:", err);

    alert(err.message || "Gagal menyimpan hasil produksi");
  } finally {
    dom.btnSimpan.disabled = false;

    dom.btnSimpan.innerHTML = "Simpan Hasil";
  }
}

/* =========================
   EVENTS
========================= */

function bindEvents(id) {
  dom.btnSimpan?.addEventListener("click", () => {
    saveHasil(id);
  });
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
   PROGRESS LABEL
========================= */

function getProgressLabel(status) {
  switch (status) {
    case "Pending Kirim":
      return "Menunggu pengiriman bahan";

    case "Dikirim":
      return "Produksi sedang berjalan";

    case "Parsial":
      return "Produksi berjalan parsial";

    case "Selesai":
      return "Produksi selesai";

    case "Void":
      return "Produksi dibatalkan";

    default:
      return "-";
  }
}
