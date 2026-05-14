import { supabase } from "../../../services/supabase";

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
