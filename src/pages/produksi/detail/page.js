import html from "./page.html?raw";

import "./page.css";

import { getDetailProduksi, updateStatusProduksi } from "../services/produksiService";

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

export function renderDetailProduksiPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initDetailProduksiPage(id) {
  initDom();

  await loadData(id);

  bindEvents(id);
}

/* =========================
   DOM INIT
========================= */

function initDom() {
  dom.produksiText = document.querySelector("#produksiText");

  dom.produkText = document.querySelector("#produkText");

  dom.tanggalText = document.querySelector("#tanggalText");

  dom.targetText = document.querySelector("#targetText");

  dom.hasilText = document.querySelector("#hasilText");

  dom.statusText = document.querySelector("#statusText");

  dom.progressLabel = document.querySelector("#progressLabel");

  dom.progressPercent = document.querySelector("#progressPercent");

  dom.progressFill = document.querySelector("#progressFill");

  dom.progressStatus = document.querySelector("#progressStatus");

  dom.bahanBody = document.querySelector("#bahanBody");

  dom.hasilBody = document.querySelector("#hasilBody");

  dom.btnInputHasil = document.querySelector("#btnInputHasil");

  dom.btnEdit = document.querySelector("#btnEdit");

  dom.btnVoid = document.querySelector("#btnVoid");
}

/* =========================
   LOAD
========================= */

async function loadData(id) {
  try {
    const data = await getDetailProduksi(id);

    if (!data) {
      throw new Error("Data produksi tidak ditemukan");
    }

    state.produksi = data;

    renderDetail();
  } catch (err) {
    console.error("LOAD DETAIL ERROR:", err);

    alert("Gagal memuat detail produksi");
  }
}

/* =========================
   RENDER
========================= */

function renderDetail() {
  const data = state.produksi;

  if (!data) return;

  const progress = data.progress || 0;

  /* HEADER */

  dom.produksiText.innerHTML = `
    ${data.no_produksi || "-"}
  `;

  /* INFO */

  dom.produkText.innerHTML = `
    ${data.produk?.nama_produk || "-"}
  `;

  dom.tanggalText.innerHTML = `
    ${data.tanggal ? new Date(data.tanggal).toLocaleDateString("id-ID") : "-"}
  `;

  dom.targetText.innerHTML = `
    ${Number(data.qty_target || 0).toLocaleString("id-ID")} kg
  `;

  dom.hasilText.innerHTML = `
    ${Number(data.qty_hasil || 0).toLocaleString("id-ID")} kg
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
    ${Number(data.qty_hasil || 0).toLocaleString("id-ID")}
    /
    ${Number(data.qty_target || 0).toLocaleString("id-ID")} kg
  `;

  dom.progressPercent.innerHTML = `
    ${progress}%
  `;

  dom.progressFill.style.width = `
    ${progress}%
  `;

  dom.progressStatus.innerHTML = getProgressLabel(data.status);

  /* BAHAN */

  renderBahan();

  /* HASIL */

  renderHasil();

  /* ACTION */

  handleActionVisibility();
}

/* =========================
   RENDER BAHAN
========================= */

function renderBahan() {
  const bahan = state.produksi?.produksi_bahan || [];

  if (!bahan.length) {
    dom.bahanBody.innerHTML = `
      <tr>
        <td
          colspan="4"
          class="empty-cell"
        >
          Tidak ada bahan
        </td>
      </tr>
    `;

    return;
  }

  dom.bahanBody.innerHTML = bahan
    .map((item) => {
      return `
        <tr>
          <td>
            ${item.produk?.nama_produk || "-"}
          </td>

          <td>
            ${Number(item.qty || 0).toLocaleString("id-ID")}
            ${item.produk?.satuan || ""}
          </td>

          <td>
            Rp ${Number(item.hpp || 0).toLocaleString("id-ID")}
          </td>

          <td>
            Rp ${Number(item.subtotal || 0).toLocaleString("id-ID")}
          </td>
        </tr>
      `;
    })
    .join("");
}

/* =========================
   RENDER HASIL
========================= */

function renderHasil() {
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
   ACTION VISIBILITY
========================= */

function handleActionVisibility() {
  const status = state.produksi?.status;

  /* VOID */

  if (status === "Void") {
    dom.btnInputHasil.style.display = "none";

    dom.btnEdit.style.display = "none";

    dom.btnVoid.style.display = "none";

    return;
  }

  /* SELESAI */

  if (status === "Selesai") {
    dom.btnInputHasil.style.display = "none";
  }
}

/* =========================
   EVENTS
========================= */

function bindEvents(id) {
  /* INPUT HASIL */

  dom.btnInputHasil?.addEventListener("click", () => {
    window.navigate(`/produksi/hasil/${id}`);
  });

  /* EDIT */

  dom.btnEdit?.addEventListener("click", () => {
    window.navigate(`/produksi/edit/${id}`);
  });

  /* VOID */

  dom.btnVoid?.addEventListener("click", async () => {
    const confirmVoid = confirm("Yakin ingin VOID produksi ini?");

    if (!confirmVoid) return;

    try {
      const result = await updateStatusProduksi(id, "Void");

      if (!result.success) {
        throw new Error(result.error);
      }

      alert("Produksi berhasil di-VOID");

      await loadData(id);
    } catch (err) {
      console.error("VOID ERROR:", err);

      alert("Gagal VOID produksi");
    }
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
