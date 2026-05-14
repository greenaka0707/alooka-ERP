import { supabase } from "./supabase";

/* =========================
   CREATE STOCK LEDGER
========================= */

export async function createStockLedger({
  produk_id,
  tanggal = new Date().toISOString(),

  tipe,
  sumber,

  ref_id = null,

  qty = 0,

  stok_sebelum = 0,
  stok_sesudah = 0,

  hpp_snapshot = 0,

  keterangan = "",
}) {
  try {
    const payload = {
      tanggal,

      produk_id,

      tipe,
      sumber,

      ref_id,

      qty,

      stok_sebelum,
      stok_sesudah,

      hpp_snapshot,

      keterangan,
    };

    const { error } = await supabase.from("stock_ledger").insert([payload]);

    if (error) {
      throw error;
    }

    return true;
  } catch (err) {
    console.error("CREATE STOCK LEDGER ERROR:", err);

    return false;
  }
}

export async function rebuildAllStock() {
  try {
    /* =========================
       RESET STOK
    ========================= */

    await supabase
      .from("produk")
      .update({
        stok: 0,
      })
      .not("id", "is", null);

    /* =========================
       AMBIL PEMBELIAN
    ========================= */

    const { data, error } = await supabase.from("pembelian_detail").select(`
          produk_id,
          qty,
          pembelian:pembelian_id (
            is_void,
            status_pembelian
          )
        `);

    if (error) {
      throw error;
    }

    const stockMap = new Map();

    /* =========================
       HITUNG STOK VALID
    ========================= */

    for (const row of data || []) {
      /* VOID */

      if (row.pembelian?.is_void) continue;

      /* BELUM SELESAI */

      if (row.pembelian?.status_pembelian !== "Selesai") continue;

      const produkId = row.produk_id;

      const qty = Number(row.qty || 0);

      stockMap.set(produkId, (stockMap.get(produkId) || 0) + qty);
    }

    /* =========================
       UPDATE STOK
    ========================= */

    for (const [produkId, stok] of stockMap.entries()) {
      await supabase
        .from("produk")
        .update({
          stok,
        })
        .eq("id", produkId);
    }

    return true;
  } catch (err) {
    console.error("REBUILD STOCK ERROR:", err);

    return false;
  }
}
