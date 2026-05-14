import html from "./page.html?raw";

import "./page.css";

import "../../../styles/tab.css";

import { getProduk } from "../../../services/produkService";

import { rebuildAllStock } from "../../../services/stockService";

export async function renderProdukPage() {
  return html;
}

export async function initProdukPage() {
  await rebuildAllStock();

  const data = await getProduk();

  /* =========================
     ELEMENT
  ========================= */

  const listBody = document.querySelector("#produkListTableBody");

  const stockBody = document.querySelector("#produkStockTableBody");

  const tabButtons = document.querySelectorAll(".tab-button");

  const tabContents = document.querySelectorAll(".tab-content");

  /* =========================
     RENDER LIST PRODUK
  ========================= */

  function renderProdukList(items) {
    listBody.innerHTML = items
      .map((item, index) => {
        return `
        <tr>

          <td class="col-no text-center">
            ${index + 1}
          </td>

          <td class="col-code">
            ${item.kode_produk || "-"}
          </td>

          <td class="col-name">
            ${item.nama_produk || "-"}
          </td>

          <td class="col-category">
            ${item.jenis_produk || "-"}
          </td>

          <td class="col-unit text-center">
            ${item.satuan || "-"}
          </td>

          <td class="col-status text-center">
            <span class="badge success">
              Aktif
            </span>
          </td>

          <td class="col-action">
            <div class="table-actions">

              <button class="table-icon primary">
                <i data-lucide="eye"></i>
              </button>

              <button class="table-icon warning">
                <i data-lucide="pencil"></i>
              </button>

              <button class="table-icon danger">
                <i data-lucide="trash-2"></i>
              </button>

            </div>
          </td>

        </tr>
      `;
      })
      .join("");
  }

  /* =========================
     RENDER SALDO STOK
  ========================= */

  function renderStockTable(items) {
    stockBody.innerHTML = items
      .map((item, index) => {
        const stok = Number(item.stok || 0);

        const hpp = Number(item.hpp_avg || 0);

        const nilaiAset = stok * hpp;

        return `
        <tr>

          <td class="col-no text-center">
            ${index + 1}
          </td>

          <td class="col-code">
            ${item.kode_produk || "-"}
          </td>

          <td class="col-name">
            ${item.nama_produk || "-"}
          </td>

          <td class="col-unit text-center">
            ${item.satuan || "-"}
          </td>

          <td class="col-stock text-right">
            ${stok.toLocaleString("id-ID")}
          </td>

          <td class="col-asset text-right">
            Rp ${nilaiAset.toLocaleString("id-ID")}
          </td>

          <td class="col-price text-right">
            Rp ${Number(item.harga_jual || 0).toLocaleString("id-ID")}
          </td>

        </tr>
      `;
      })
      .join("");
  }

  /* =========================
     INITIAL RENDER
  ========================= */

  renderProdukList(data);

  renderStockTable(data);

  /* =========================
     TAB SWITCH
  ========================= */

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;

      tabButtons.forEach((b) => {
        b.classList.remove("active");
      });

      btn.classList.add("active");

      tabContents.forEach((content) => {
        content.classList.remove("active");
      });

      document.querySelector(`#tab-${tab}`).classList.add("active");
    });
  });
}
