import html from "./page.html?raw";

import "./page.css";

import { getDetailPembelian, voidPembelian } from "../services/pembelianService";

/* =========================
   STATE
========================= */

let isLoading = false;

/* =========================
   RENDER
========================= */

export function renderDetailPembelianPage() {
  return html;
}

/* =========================
   INIT
========================= */

export async function initDetailPembelianPage(input) {
  if (isLoading) return;

  try {
    isLoading = true;

    const id = input && typeof input === "object" ? input.id : input;

    /* VALIDASI */

    if (!id || id === "undefined") {
      alert("ID transaksi tidak valid");

      return window.navigate("/pembelian");
    }

    /* GET DETAIL */

    const data = await getDetailPembelian(id);

    if (!data) {
      alert("Data transaksi tidak ditemukan");

      return window.navigate("/pembelian");
    }

    /* RENDER */

    renderDetail(data);

    /* EVENTS */

    initEvents(id, data);
  } catch (err) {
    console.error("INIT DETAIL ERROR:", err);

    alert("Terjadi kesalahan saat membuka detail");
  } finally {
    isLoading = false;
  }
}

/* =========================
   EVENTS
========================= */

function initEvents(id, data) {
  /* RESET NODE */

  const oldBtnPrint = document.querySelector("#btnPrint");

  const oldBtnEdit = document.querySelector("#btnEdit");

  const oldBtnDelete = document.querySelector("#btnDelete");

  if (oldBtnPrint) {
    oldBtnPrint.replaceWith(oldBtnPrint.cloneNode(true));
  }

  if (oldBtnEdit) {
    oldBtnEdit.replaceWith(oldBtnEdit.cloneNode(true));
  }

  if (oldBtnDelete) {
    oldBtnDelete.replaceWith(oldBtnDelete.cloneNode(true));
  }

  /* RE-QUERY */

  const btnPrint = document.querySelector("#btnPrint");

  const btnEdit = document.querySelector("#btnEdit");

  const btnDelete = document.querySelector("#btnDelete");

  const isVoid = (data.status_pembelian || "").toLowerCase() === "void";

  /* PRINT */

  if (btnPrint) {
    btnPrint.onclick = () => {
      window.print();
    };
  }

  /* BLOCK VOID */

  if (isVoid) {
    if (btnEdit) {
      btnEdit.disabled = true;

      btnEdit.textContent = "Sudah Void";
    }

    if (btnDelete) {
      btnDelete.disabled = true;

      btnDelete.textContent = "Sudah Void";
    }

    return;
  }

  /* EDIT */

  if (btnEdit) {
    btnEdit.onclick = () => {
      window.navigate(`/pembelian/edit/${id}`);
    };
  }

  /* VOID */

  if (btnDelete) {
    btnDelete.onclick = async () => {
      const confirmDelete = confirm("Void transaksi ini?");

      if (!confirmDelete) return;

      try {
        btnDelete.disabled = true;

        btnDelete.textContent = "Memproses...";

        const success = await voidPembelian(id);

        if (!success) {
          throw new Error("Void gagal");
        }

        alert("Transaksi berhasil di-void");

        setTimeout(() => {
          window.navigate("/pembelian");
        }, 300);
      } catch (err) {
        console.error("VOID ERROR:", err);

        alert("Gagal void transaksi");

        btnDelete.disabled = false;

        btnDelete.textContent = "Void";
      }
    };
  }
}

/* =========================
   RENDER DETAIL
========================= */

function renderDetail(data) {
  renderHeader(data);

  renderItems(data);
}

/* =========================
   RENDER HEADER
========================= */

function renderHeader(data) {
  setText("#invoiceText", data.no_po || "-");

  setText("#customerText", data.supplier?.nama_supplier || "-");

  setText("#tanggalText", data.tanggal ? new Date(data.tanggal).toLocaleDateString("id-ID") : "-");

  setText("#pembayaranText", data.pembayaran || "-");

  setText("#statusText", data.status_pembelian || data.status || "-");

  setText("#totalText", formatRupiah(data.total || 0));
}

/* =========================
   RENDER ITEMS
========================= */

function renderItems(data) {
  const tbody = document.querySelector("#detailItemBody");

  if (!tbody) return;

  const rawItems = data.pembelian_detail || data.items || [];

  const uniqueMap = new Map();

  rawItems.forEach((item) => {
    const key = item.produk_id || item.produk?.id;

    if (!key) return;

    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, item);
    }
  });

  const items = [...uniqueMap.values()];

  /* EMPTY */

  if (!Array.isArray(items) || items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td
          colspan="4"
          class="empty-state"
        >
          Tidak ada data produk
        </td>
      </tr>
    `;

    return;
  }

  /* RENDER */

  tbody.innerHTML = items
    .map((item) => {
      const namaProduk = item.produk?.nama_produk || "Produk Tidak Dikenal";

      const qty = Number(item.qty || 0);

      const harga = Number(item.harga || 0);

      const subtotal = Number(item.subtotal || 0);

      return `
        <tr>
          <td>
            ${namaProduk}
          </td>

          <td>
            ${qty.toLocaleString("id-ID")}
          </td>

          <td>
            ${formatRupiah(harga)}
          </td>

          <td>
            ${formatRupiah(subtotal)}
          </td>
        </tr>
      `;
    })
    .join("");
}

/* =========================
   HELPERS
========================= */

function setText(selector, value) {
  const element = document.querySelector(selector);

  if (!element) return;

  element.textContent = value;
}

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}
