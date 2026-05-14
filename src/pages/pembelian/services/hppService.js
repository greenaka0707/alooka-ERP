import { supabase } from "../../../services/supabase";
/* =========================
   CORE: RECOMPUTE HPP
========================= */

export async function recomputeHPP(produk_id) {
  try {
    const { data, error } = await supabase
      .from("pembelian_detail")
      .select(
        `
        qty,
        harga,
        pembelian:pembelian_id (
          is_void,
          status_pembelian
        )
      `,
      )
      .eq("produk_id", produk_id);

    if (error) throw error;

    const validRows = (data || []).filter((row) => !row.pembelian?.is_void && row.pembelian?.status_pembelian !== "Void");

    if (validRows.length === 0) {
      await supabase
        .from("produk")
        .update({
          hpp_avg: 0,
          hpp_last_update: new Date().toISOString(),
        })
        .eq("id", produk_id);

      return 0;
    }

    let totalQty = 0;
    let totalNilai = 0;

    for (const row of validRows) {
      const qty = Number(row.qty || 0);
      const harga = Number(row.harga || 0);

      if (qty <= 0 || harga <= 0) continue;

      totalQty += qty;
      totalNilai += qty * harga;
    }

    const hppAvg = totalQty > 0 ? Number((totalNilai / totalQty).toFixed(2)) : 0;

    await supabase
      .from("produk")
      .update({
        hpp_avg: hppAvg,
        hpp_last_update: new Date().toISOString(),
      })
      .eq("id", produk_id);

    return hppAvg;
  } catch (err) {
    console.error("HPP ERROR:", err);
    return 0;
  }
}

/* =========================
   BATCH: REBUILD ALL PRODUK
========================= */

export async function rebuildAllHPP() {
  try {
    const { data, error } = await supabase.from("produk").select("id");

    if (error) throw error;

    for (const p of data || []) {
      await recomputeHPP(p.id);
    }

    return true;
  } catch (err) {
    console.error("REBUILD ALL HPP ERROR:", err);
    return false;
  }
}

/* =========================
   OPTIONAL: GET CURRENT HPP
========================= */

export async function getHPPProduk(produk_id) {
  try {
    const { data, error } = await supabase.from("produk").select("hpp_avg").eq("id", produk_id).single();

    if (error) throw error;

    return Number(data?.hpp_avg || 0);
  } catch (err) {
    console.error("GET HPP ERROR:", err);
    return 0;
  }
}
