import { supabase } from "../../../services/supabase";

/* =========================
   POSTING STOCK PRODUKSI
========================= */

export async function postingProduksiStok(produksiId) {
  try {
    /* =========================
       GET DATA PRODUKSI
    ========================= */

    const { data, error } = await supabase
      .from("produksi")
      .select(
        `
        id,
        no_produksi,
        produk_hasil_id,
        qty_target,
        qty_hasil,
        yield_percentage,
        biaya_jasa,

        produksi_bahan (
          produk_id,
          qty,
          hpp
        )
      `,
      )
      .eq("id", produksiId)
      .single();

    if (error) throw error;

    const ref = data.no_produksi;

    const bahan = data.produksi_bahan || [];

    const hasilQty = Number(data.qty_hasil || 0);

    /* =========================
       GUARD: DOUBLE POST
    ========================= */

    const { data: existing } = await supabase.from("arus_stok").select("id").eq("ref_id", ref).eq("tipe", "PRODUKSI");

    if (existing?.length > 0) {
      return {
        success: true,
        skipped: true,
      };
    }

    /* =========================
       VALIDASI HASIL
    ========================= */

    if (hasilQty <= 0) {
      throw new Error("Qty hasil produksi belum diisi");
    }

    const now = new Date().toISOString();

    /* =========================
       1. GB OUT (BAHAN)
    ========================= */

    const keluarPayload = bahan.map((item) => ({
      tanggal: now,

      ref_id: ref,

      produk_id: item.produk_id,

      masuk: 0,

      keluar: Number(item.qty || 0),

      hpp: Number(item.hpp || 0),

      keterangan: "PRODUKSI BAHAN",

      tipe: "PRODUKSI",
    }));

    /* =========================
       2. RB IN (HASIL)
    ========================= */

    const hasilPayload = [
      {
        tanggal: now,

        ref_id: ref,

        produk_id: data.produk_hasil_id,

        masuk: hasilQty,

        keluar: 0,

        hpp: calculateHPP(data),

        keterangan: "PRODUKSI HASIL",

        tipe: "PRODUKSI",
      },
    ];

    /* =========================
       3. BIAYA JASA
    ========================= */

    const biayaPayload = [
      {
        tanggal: now,

        ref_id: ref,

        produk_id: null,

        masuk: 0,

        keluar: 0,

        hpp: Number(data.biaya_jasa || 0),

        keterangan: "BIAYA ROASTING",

        tipe: "PRODUKSI_COST",
      },
    ];

    /* =========================
       INSERT ALL
    ========================= */

    const { error: insertError } = await supabase.from("arus_stok").insert([...keluarPayload, ...hasilPayload, ...biayaPayload]);

    if (insertError) throw insertError;

    return {
      success: true,
    };
  } catch (err) {
    console.error("POSTING PRODUKSI STOK ERROR:", err);

    return {
      success: false,
      error: err.message || "Gagal posting stok produksi",
    };
  }
}

/* =========================
   HPP CALC (SAFE)
========================= */

function calculateHPP(data) {
  const bahan = data.produksi_bahan || [];

  const totalBahan = bahan.reduce((t, i) => t + Number(i.qty || 0) * Number(i.hpp || 0), 0);

  const biaya = Number(data.biaya_jasa || 0);

  const totalCost = totalBahan + biaya;

  const hasil = Number(data.qty_hasil || 1);

  const hpp = totalCost / hasil;

  return Math.round(hpp);
}
