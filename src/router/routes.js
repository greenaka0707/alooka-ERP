import { renderDashboardPage } from "../pages/dashboard/index/page";

/* =========================
   PRODUK
========================= */

import { renderProdukPage, initProdukPage } from "../pages/produk/index/page";

/* =========================
   PENJUALAN
========================= */

import { renderPenjualanPage, initPenjualanPage } from "../pages/penjualan/index/page";

import { renderDetailPenjualanPage, initDetailPenjualanPage } from "../pages/penjualan/detail/page";

import { renderCreatePenjualanPage, initCreatePenjualanPage } from "../pages/penjualan/create/page";

import { renderEditPenjualanPage, initEditPenjualanPage } from "../pages/penjualan/edit/page";

/* =========================
   PEMBELIAN
========================= */

import { renderPembelianPage, initPembelianPage } from "../pages/pembelian/index/page";

import { renderDetailPembelianPage, initDetailPembelianPage } from "../pages/pembelian/detail/page";

import { renderCreatePembelianPage, initCreatePembelianPage } from "../pages/pembelian/create/page";

import { renderEditPembelianPage, initEditPembelianPage } from "../pages/pembelian/edit/page";

/* =========================
   PRODUKSI
========================= */

import { renderProduksiPage, initProduksiPage } from "../pages/produksi/index/page";

import { renderCreateProduksiPage, initCreateProduksiPage } from "../pages/produksi/create/page";

import { renderDetailProduksiPage, initDetailProduksiPage } from "../pages/produksi/detail/page";

import { renderHasilProduksiPage, initHasilProduksiPage } from "../pages/produksi/hasil/page";

import { renderArusStokPage, initArusStokPage } from "../pages/stok/arus/page";

/* =========================
   ROUTES
========================= */

export const routes = {
  /* =========================
     DASHBOARD
  ========================= */

  "/": {
    render: renderDashboardPage,
  },

  /* =========================
     PRODUK
  ========================= */

  "/produk": {
    render: renderProdukPage,

    init: initProdukPage,
  },

  /* =========================
     PENJUALAN
  ========================= */

  "/penjualan": {
    render: renderPenjualanPage,

    init: initPenjualanPage,
  },

  "/penjualan/create": {
    render: renderCreatePenjualanPage,

    init: initCreatePenjualanPage,
  },

  "/penjualan/detail/:id": {
    render: (params) => renderDetailPenjualanPage(params.id),

    init: (params) => initDetailPenjualanPage(params.id),
  },

  "/penjualan/edit/:id": {
    render: (params) => renderEditPenjualanPage(params.id),

    init: (params) => initEditPenjualanPage(params.id),
  },

  /* =========================
     PEMBELIAN
  ========================= */

  "/pembelian": {
    render: renderPembelianPage,

    init: initPembelianPage,
  },

  "/pembelian/create": {
    render: renderCreatePembelianPage,

    init: initCreatePembelianPage,
  },

  "/pembelian/detail/:id": {
    render: (params) => renderDetailPembelianPage(params.id),

    init: (params) => initDetailPembelianPage(params.id),
  },

  "/pembelian/edit/:id": {
    render: (params) => renderEditPembelianPage(params.id),

    init: (params) => initEditPembelianPage(params.id),
  },

  /* =========================
     PRODUKSI
  ========================= */

  "/produksi": {
    render: renderProduksiPage,

    init: initProduksiPage,
  },

  "/produksi/create": {
    render: renderCreateProduksiPage,

    init: initCreateProduksiPage,
  },

  "/produksi/detail/:id": {
    render: (params) => renderDetailProduksiPage(params.id),

    init: (params) => initDetailProduksiPage(params.id),
  },

  "/produksi/hasil/:id": {
    render: (params) => renderHasilProduksiPage(params.id),

    init: (params) => initHasilProduksiPage(params.id),
  },

  /* =========================
     STOK
  ========================= */

  "/stok": {
    render: renderArusStokPage,

    init: initArusStokPage,
  },
};
