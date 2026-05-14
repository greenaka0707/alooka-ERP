import { supabase } from "../../../services/supabase";

import { postingProduksiStok } from "./stockMovement";

/* =========================
   GET PRODUKSI
========================= */

export async function getProduksi({ page = 1, perPage = 10, search = "", status = "Semua", startDate = "", endDate = "", sortField = "tanggal", sortDirection = "desc" } = {}) {
  try {
    let query = supabase.from("produksi").select(
      `
        *,
        produk:produk_hasil_id (
          id,
          nama_produk,
          satuan
        )
      `,
      { count: "exact" },
    );

    /* SEARCH */
    if (search) {
      query = query.or(`
        no_produksi.ilike.%${search}%,
        status.ilike.%${search}%
      `);
    }

    /* STATUS */
    if (status !== "Semua") {
      query = query.eq("status", status);
    }

    /* DATE */
    if (startDate) {
      query = query.gte("tanggal", startDate);
    }

    if (endDate) {
      query = query.lte("tanggal", endDate);
    }

    /* SORT */
    query = query.order(sortField, {
      ascending: sortDirection === "asc",
    });

    /* PAGINATION */
    const from = (page - 1) * perPage;
    const to = from + perPage - 1;

    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: (data || []).map(normalizeProduksi).filter(Boolean),

      count: count || 0,
    };
  } catch (err) {
    console.error("GET PRODUKSI ERROR:", err);

    return {
      data: [],
      count: 0,
    };
  }
}

/* =========================
   GET DETAIL PRODUKSI
========================= */

export async function getDetailProduksi(id) {
  try {
    const { data, error } = await supabase
      .from("produksi")
      .select(
        `
        *,

        produk:produk_hasil_id (
          id,
          nama_produk,
          satuan
        ),

        produksi_bahan (
          id,
          produk_id,
          qty,
          hpp,
          subtotal,

          produk:produk_id (
            id,
            nama_produk,
            satuan,
            stok,
            hpp_avg
          )
        ),

        produksi_hasil (
          id,
          tanggal,
          qty_hasil,
          keterangan
        )
      `,
      )
      .eq("id", id)
      .single();

    if (error) throw error;

    /* SORT HISTORY */
    data.produksi_hasil = (data.produksi_hasil || []).sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

    return normalizeProduksi(data);
  } catch (err) {
    console.error("GET DETAIL PRODUKSI ERROR:", err);

    return null;
  }
}

/* =========================
   CREATE PRODUKSI
========================= */

export async function createProduksi(payload) {
  try {
    const { bahan = [], ...header } = payload;

    /* VALIDASI */
    if (Number(header.qty_target || 0) <= 0) {
      throw new Error("Target produksi harus lebih dari 0");
    }

    if (!Array.isArray(bahan) || bahan.length === 0) {
      throw new Error("Bahan produksi kosong");
    }

    /* HEADER INSERT */
    const { data: produksi, error: headerError } = await supabase
      .from("produksi")
      .insert([
        {
          ...header,
          qty_target: Number(header.qty_target || 0),
          qty_hasil: 0,
          yield_percentage: Number(header.yield_percentage || 0),
          biaya_jasa: Number(header.biaya_jasa || 0),
          status: header.status || "Pending Kirim",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (headerError) throw headerError;

    if (!produksi?.id) {
      throw new Error("ID produksi tidak ditemukan");
    }

    /* DETAIL INSERT */
    const bahanPayload = bahan
      .filter((item) => item.produk_id && Number(item.qty || 0) > 0)
      .map((item) => ({
        produksi_id: produksi.id,
        produk_id: item.produk_id,
        qty: Number(item.qty || 0),
        hpp: Number(item.hpp || 0),
        subtotal: Number(item.subtotal || 0),
      }));

    if (bahanPayload.length === 0) {
      await supabase.from("produksi").delete().eq("id", produksi.id);

      throw new Error("Detail bahan kosong");
    }

    const { error: bahanError } = await supabase.from("produksi_bahan").insert(bahanPayload);

    if (bahanError) {
      await supabase.from("produksi").delete().eq("id", produksi.id);

      throw bahanError;
    }

    return {
      success: true,
      data: normalizeProduksi(produksi),
    };
  } catch (err) {
    console.error("CREATE PRODUKSI ERROR:", err);

    return {
      success: false,
      error: err.message || "Gagal membuat produksi",
    };
  }
}

/* =========================
   UPDATE STATUS (STEP 3 TRIGGER)
========================= */

export async function updateStatusProduksi(id, newStatus) {
  try {
    const allowedStatus = ["Pending Kirim", "Dikirim", "Parsial", "Selesai", "Void"];

    if (!allowedStatus.includes(newStatus)) {
      throw new Error("Status tidak valid");
    }

    /* GET CURRENT */
    const { data: current } = await supabase.from("produksi").select("status, stock_posted").eq("id", id).single();

    /* ANTI DOUBLE POST */
    if (newStatus === "Selesai" && current?.stock_posted) {
      return {
        success: true,
        message: "Already posted",
      };
    }

    /* UPDATE STATUS */
    const { data, error } = await supabase
      .from("produksi")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    /* =========================
       STEP 3 ENGINE TRIGGER
    ========================= */

    if (newStatus === "Selesai") {
      await postingProduksiStok(id);

      await supabase
        .from("produksi")
        .update({
          stock_posted: true,
        })
        .eq("id", id);
    }

    return {
      success: true,
      data: normalizeProduksi(data),
    };
  } catch (err) {
    console.error("UPDATE STATUS ERROR:", err);

    return {
      success: false,
      error: err.message || "Gagal update status",
    };
  }
}

/* =========================
   DELETE PRODUKSI
========================= */

export async function deleteProduksi(id) {
  try {
    await supabase.from("produksi_hasil").delete().eq("produksi_id", id);

    await supabase.from("produksi_bahan").delete().eq("produksi_id", id);

    const { error } = await supabase.from("produksi").delete().eq("id", id);

    if (error) throw error;

    return { success: true };
  } catch (err) {
    console.error("DELETE PRODUKSI ERROR:", err);

    return {
      success: false,
      error: err.message || "Gagal menghapus produksi",
    };
  }
}

/* =========================
   GET PRODUK (STOK SOURCE)
========================= */

export async function getProduk() {
  try {
    const { data, error } = await supabase
      .from("produk")
      .select(
        `
        id,
        nama_produk,
        satuan,
        stok,
        hpp_avg
      `,
      )
      .order("nama_produk");

    if (error) throw error;

    return (data || []).map((item) => ({
      id: item.id,
      nama_produk: item.nama_produk || "",
      satuan: item.satuan || "",
      stok: Number(item.stok || 0),
      hpp_avg: Number(item.hpp_avg || 0),
    }));
  } catch (err) {
    console.error("GET PRODUK ERROR:", err);

    return [];
  }
}

/* =========================
   GENERATE NO PRODUKSI
========================= */

export function generateNoProduksi() {
  const now = new Date();

  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");

  return `PROD-${yyyy}${mm}${dd}-${Date.now().toString().slice(-6)}`;
}

/* =========================
   NORMALIZE PRODUKSI
========================= */

function normalizeProduksi(item) {
  if (!item) return null;

  const qtyTarget = Number(item.qty_target || 0);
  const qtyHasil = Number(item.qty_hasil || 0);

  return {
    ...item,
    qty_target: qtyTarget,
    qty_hasil: qtyHasil,
    progress: qtyTarget > 0 ? Math.min(Math.round((qtyHasil / qtyTarget) * 100), 100) : 0,
  };
}
