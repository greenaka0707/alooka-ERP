export const menuItems = [
  {
    title: "Dashboard",
    path: "/",
  },

  {
    section: "TRANSAKSI",

    children: [
      {
        title: "Penjualan",
        path: "/penjualan",
      },

      {
        title: "Pembelian",
        path: "/pembelian",
      },

      {
        title: "Produksi",
        path: "/produksi",
      },
    ],
  },

  {
    section: "MASTER",

    children: [
      {
        title: "Produk",
        path: "/produk",
      },

      {
        title: "Customer",
        path: "/customer",
      },

      {
        title: "Supplier",
        path: "/supplier",
      },
    ],
  },
];
