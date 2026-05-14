import { supabase } from "./supabase";

/* =========================
   GET PRODUK LIST (FIXED)
========================= */

export async function getProduk() {
  try {
    const { data, error } = await supabase
      .from("produk")
      .select(
        `
  id,
  kode_produk,
  nama_produk,
  kategori,
  jenis_produk,
  satuan,
  stok,
  hpp_avg,
  harga_jual
`,
      )
      .order("jenis_produk")
      .order("nama_produk");

    if (error) {
      throw error;
    }

    return (data || []).map((item) => ({
      id: item.id,

      kode_produk: item.kode_produk || "-",

      nama_produk: item.nama_produk || "",

      kategori: item.kategori || "-",

      jenis_produk: item.jenis_produk || "-",

      satuan: item.satuan || "-",

      stok: Number(item.stok || 0),

      hpp_avg: Number(item.hpp_avg || 0),

      harga_jual: Number(item.harga_jual || 0),
    }));
  } catch (err) {
    console.error("GET PRODUK ERROR:", err);

    return [];
  }
}

/* =========================
   GET SINGLE PRODUK
========================= */

export async function getProdukById(id) {
  try {
    const { data, error } = await supabase
      .from("produk")
      .select(
        `
        id,
        kode_produk,
        nama_produk,
        stok,
        hpp_avg
      `,
      )
      .eq("id", id)
      .single();

    if (error) throw error;

    return {
      id: data.id,

      kode_produk: data.kode_produk || "-",

      nama_produk: data.nama_produk,

      stok: Number(data.stok || 0),

      hpp: Number(data.hpp_avg || 0),
    };
  } catch (err) {
    console.error("GET PRODUK BY ID ERROR:", err);

    return null;
  }
}

/* =========================
   UPDATE PRODUK
========================= */

export async function updateProduk(id, payload) {
  try {
    const { error } = await supabase
      .from("produk")
      .update({
        ...payload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    return true;
  } catch (err) {
    console.error("UPDATE PRODUK ERROR:", err);
    return false;
  }
}
