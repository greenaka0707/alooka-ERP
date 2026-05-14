const mockArusStokData = [
  {
    tanggal: "2026-05-10",
    no_ref: "RB-001",
    tipe: "Masuk",
    sumber: "Pembelian",
    nama_produk: "Kabel HDMI 2m",
    masuk: 120,
    keluar: 0,
    saldo: 120,
    hpp_snapshot: 125000,
    keterangan: "Penerimaan stok dari pemasok A",
  },
  {
    tanggal: "2026-05-11",
    no_ref: "RB-002",
    tipe: "Keluar",
    sumber: "Penjualan",
    nama_produk: "Kabel HDMI 2m",
    masuk: 0,
    keluar: 32,
    saldo: 88,
    hpp_snapshot: 125000,
    keterangan: "Pengiriman ke toko cabang Surabaya",
  },
  {
    tanggal: "2026-05-11",
    no_ref: "RB-003",
    tipe: "Masuk",
    sumber: "Retur Supplier",
    nama_produk: "Adaptor USB-C",
    masuk: 42,
    keluar: 0,
    saldo: 42,
    hpp_snapshot: 94000,
    keterangan: "Retur barang rusak dari vendor X",
  },
  {
    tanggal: "2026-05-12",
    no_ref: "RB-004",
    tipe: "Keluar",
    sumber: "Transfer Gudang",
    nama_produk: "Adaptor USB-C",
    masuk: 0,
    keluar: 12,
    saldo: 30,
    hpp_snapshot: 94000,
    keterangan: "Transfer ke gudang cabang Jakarta",
  },
  {
    tanggal: "2026-05-13",
    no_ref: "RB-005",
    tipe: "Masuk",
    sumber: "Produksi",
    nama_produk: "Pengisi Daya 65W",
    masuk: 18,
    keluar: 0,
    saldo: 18,
    hpp_snapshot: 186000,
    keterangan: "Hasil produksi batch 15 Mei",
  },
  {
    tanggal: "2026-05-13",
    no_ref: "RB-006",
    tipe: "Keluar",
    sumber: "Penjualan",
    nama_produk: "Pengisi Daya 65W",
    masuk: 0,
    keluar: 7,
    saldo: 11,
    hpp_snapshot: 186000,
    keterangan: "Pesanan retail online #345",
  },
  {
    tanggal: "2026-05-14",
    no_ref: "RB-007",
    tipe: "Masuk",
    sumber: "Pembelian",
    nama_produk: "Kabel Lightning",
    masuk: 200,
    keluar: 0,
    saldo: 200,
    hpp_snapshot: 46000,
    keterangan: "Pengadaan stock untuk promosi bulan ini",
  },
  {
    tanggal: "2026-05-14",
    no_ref: "RB-008",
    tipe: "Keluar",
    sumber: "Penjualan",
    nama_produk: "Kabel Lightning",
    masuk: 0,
    keluar: 48,
    saldo: 152,
    hpp_snapshot: 46000,
    keterangan: "Pengiriman pesanan pelanggan retail",
  },
  {
    tanggal: "2026-05-15",
    no_ref: "RB-009",
    tipe: "Masuk",
    sumber: "Retur Customer",
    nama_produk: "Kabel HDMI 2m",
    masuk: 5,
    keluar: 0,
    saldo: 93,
    hpp_snapshot: 125000,
    keterangan: "Retur pelanggan diterima bersih",
  },
  {
    tanggal: "2026-05-15",
    no_ref: "RB-010",
    tipe: "Keluar",
    sumber: "Transfer Gudang",
    nama_produk: "Kabel Lightning",
    masuk: 0,
    keluar: 24,
    saldo: 128,
    hpp_snapshot: 46000,
    keterangan: "Distribusi ke cabang Bandung",
  },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function matchesFilter(item, filters) {
  const startDate = filters.startDate ? new Date(filters.startDate) : null;
  const endDate = filters.endDate ? new Date(filters.endDate) : null;
  const product = filters.product || "Semua Produk";
  const tipe = filters.tipe || "Semua";
  const noRef = (filters.noRef || "").toLowerCase();
  const search = (filters.search || "").toLowerCase();

  if (startDate && new Date(item.tanggal) < startDate) return false;
  if (endDate && new Date(item.tanggal) > endDate) return false;
  if (product !== "Semua Produk" && item.nama_produk !== product) return false;
  if (tipe !== "Semua" && item.tipe !== tipe) return false;
  if (noRef && !item.no_ref.toLowerCase().includes(noRef)) return false;
  if (search && ![item.nama_produk, item.sumber, item.no_ref, item.tipe, item.keterangan].join(" ").toLowerCase().includes(search)) {
    return false;
  }

  return true;
}

export async function getArusStokMovements({ page = 1, perPage = 12, filters = {} } = {}) {
  await sleep(280);

  const filtered = mockArusStokData.filter((item) => matchesFilter(item, filters));
  const start = (page - 1) * perPage;
  const end = start + perPage;

  return {
    data: filtered.slice(start, end),
    count: filtered.length,
  };
}

export async function getArusStokSummary(filters = {}) {
  await sleep(120);

  const filtered = mockArusStokData.filter((item) => matchesFilter(item, filters));
  const products = Array.from(new Set(mockArusStokData.map((item) => item.nama_produk))).sort();
  const totalMasuk = filtered.reduce((sum, item) => sum + Number(item.masuk || 0), 0);
  const totalKeluar = filtered.reduce((sum, item) => sum + Number(item.keluar || 0), 0);
  const saldoMovement = totalMasuk - totalKeluar;
  const totalTransactions = filtered.length;

  return {
    products,
    totalMasuk,
    totalKeluar,
    saldoMovement,
    totalTransactions,
  };
}
