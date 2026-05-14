import { supabase } from "../../../services/supabase";
import { recomputeHPP } from "./hppService";
import { createStockLedger } from "../../../services/stockService";

/* =========================
   GET PEMBELIAN
========================= */

export async function getPembelian({ page = 1, perPage = 10, search = "", status = "Semua", startDate = "", endDate = "", sortField = "tanggal", sortDirection = "desc" } = {}) {
  try {
    let query = supabase.from("pembelian").select(
      `
        *,
        supplier:supplier_id (
          id,
          nama_supplier
        )
      `,
      {
        count: "exact",
      },
    );

    /* SEARCH */

    if (search) {
      query = query.ilike("no_po", `%${search}%`);
    }

    /* STATUS */

    if (status === "Void") {
      query = query.eq("is_void", true);
    } else if (status && status !== "Semua") {
      query = query.eq("status_pembelian", status).eq("is_void", false);
    } else {
      query = query.eq("is_void", false);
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

    if (error) {
      throw error;
    }

    return {
      data: data || [],
      count: count || 0,
    };
  } catch (err) {
    console.error("GET PEMBELIAN ERROR:", err);

    return {
      data: [],
      count: 0,
    };
  }
}

/* =========================
   GET DETAIL
========================= */

export async function getDetailPembelian(id) {
  try {
    const { data, error } = await supabase
      .from("pembelian")
      .select(
        `
      *,
      supplier:supplier_id (
        id,
        nama_supplier
      ),
      pembelian_detail (
        id,
        qty,
        harga,
        diskon,
        subtotal,
        produk:produk_id (
          id,
          nama_produk,
          satuan
        )
      )
    `,
      )
      .eq("id", id)
      .single();

    if (error) {
      throw error;
    }

    return data;
  } catch (err) {
    console.error("GET DETAIL PEMBELIAN ERROR:", err);

    return null;
  }
}

/* =========================
   CREATE
========================= */

export async function createPembelian(payload) {
  try {
    const { items = [], ...header } = payload;

    header.status_pembelian = header.status_pembelian || "Pending";

    /* =========================
       VALIDASI
    ========================= */

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Item transaksi kosong");
    }

    /* =========================
       INSERT HEADER
    ========================= */

    const { data: pembelian, error: headerError } = await supabase
      .from("pembelian")
      .insert([
        {
          ...header,

          created_at: new Date().toISOString(),

          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (headerError) {
      throw headerError;
    }

    if (!pembelian?.id) {
      throw new Error("ID pembelian tidak ditemukan");
    }

    /* =========================
       DETAIL PAYLOAD
    ========================= */

    const uniqueMap = new Map();

    items.forEach((item) => {
      const produkId = item.produk_id || item.produkId || item.product_id;

      if (!produkId) return;

      const qty = Number(item.qty || 0);

      const harga = Number(item.harga || 0);

      const bruto = qty * harga;

      const diskon = Number(item.diskon || 0);

      const subtotal = Number(item.subtotal || 0) || bruto - diskon;

      if (qty <= 0) return;

      /* =========================
         MERGE DUPLICATE
      ========================= */

      if (uniqueMap.has(produkId)) {
        const existing = uniqueMap.get(produkId);

        existing.qty += qty;

        existing.diskon += diskon;

        existing.subtotal += subtotal;

        existing.bruto = (existing.bruto || 0) + bruto;

        existing.harga = existing.qty > 0 ? existing.bruto / existing.qty : 0;

        return;
      }

      uniqueMap.set(produkId, {
        pembelian_id: pembelian.id,

        produk_id: produkId,

        qty,

        harga,

        bruto,

        diskon,

        subtotal,
      });
    });

    const detailPayload = [...uniqueMap.values()];

    const cleanPayload = detailPayload.map(({ bruto, ...rest }) => rest);

    if (cleanPayload.length === 0) {
      await supabase.from("pembelian").delete().eq("id", pembelian.id);

      throw new Error("Detail transaksi kosong");
    }

    /* =========================
       INSERT DETAIL
    ========================= */

    const { error: detailError } = await supabase.from("pembelian_detail").insert(cleanPayload);

    if (detailError) {
      await supabase.from("pembelian").delete().eq("id", pembelian.id);

      throw detailError;
    }

    /* =========================
       NOTE
    ========================= */

    /*
      STOCK BELUM MASUK
      HPP BELUM DIHITUNG
      LEDGER BELUM DIBUAT

      Inventory hanya diproses
      saat status = "Selesai"
    */

    return {
      success: true,

      data: pembelian,
    };
  } catch (err) {
    console.error("CREATE PEMBELIAN ERROR:", err);

    return {
      success: false,

      error: err.message || "Gagal membuat pembelian",
    };
  }
}

/* =========================
   UPDATE
========================= */

export async function updatePembelian(id, payload) {
  try {
    const { items = [], ...header } = payload;

    header.status_pembelian = header.status_pembelian || "Pending";

    /* =========================
       VALIDASI
    ========================= */

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Item transaksi kosong");
    }

    /* =========================
       AMBIL STATUS LAMA
    ========================= */

    const { data: currentPembelian } = await supabase.from("pembelian").select("status_pembelian").eq("id", id).single();

    const oldStatus = currentPembelian?.status_pembelian || "Pending";

    const isInventoryProcessed = oldStatus === "Selesai";

    /* =========================
       AMBIL DETAIL LAMA
    ========================= */

    const { data: oldDetails } = await supabase.from("pembelian_detail").select("produk_id, qty, harga").eq("pembelian_id", id);

    const oldProdukIds = [...new Set((oldDetails || []).map((i) => i.produk_id))];

    /* =========================
       ROLLBACK STOK LAMA
    ========================= */

    if (isInventoryProcessed) {
      for (const item of oldDetails || []) {
        const qty = Number(item.qty || 0);

        const { data: produk } = await supabase.from("produk").select("stok").eq("id", item.produk_id).single();

        const stokLama = Number(produk?.stok || 0);

        const stokBaru = Math.max(stokLama - qty, 0);

        await supabase
          .from("produk")
          .update({
            stok: stokBaru,

            updated_at: new Date().toISOString(),
          })
          .eq("id", item.produk_id);

        /* =========================
           STOCK LEDGER
        ========================= */

        await createStockLedger({
          produk_id: item.produk_id,

          tipe: "KELUAR",

          sumber: "ROLLBACK_PEMBELIAN",

          ref_id: id,

          qty,

          stok_sebelum: stokLama,

          stok_sesudah: stokBaru,

          hpp_snapshot: Number(item.harga || 0),

          keterangan: "Rollback Edit Pembelian",
        });
      }
    }

    /* =========================
       UPDATE HEADER
    ========================= */

    const { error: headerError } = await supabase
      .from("pembelian")
      .update({
        ...header,

        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("is_void", false);

    if (headerError) {
      throw headerError;
    }

    /* =========================
       DETAIL PAYLOAD
    ========================= */

    const uniqueMap = new Map();

    items.forEach((item) => {
      const produkId = item.produk_id || item.produkId || item.product_id;

      if (!produkId) return;

      const qty = Number(item.qty || 0);

      const harga = Number(item.harga || 0);

      const bruto = qty * harga;

      const diskon = Number(item.diskon || 0);

      const subtotal = Number(item.subtotal || 0) || bruto - diskon;

      if (qty <= 0) return;

      /* =========================
         MERGE DUPLICATE
      ========================= */

      if (uniqueMap.has(produkId)) {
        const existing = uniqueMap.get(produkId);

        existing.qty += qty;

        existing.diskon += diskon;

        existing.subtotal += subtotal;

        existing.bruto = (existing.bruto || 0) + bruto;

        existing.harga = existing.qty > 0 ? existing.bruto / existing.qty : 0;

        return;
      }

      uniqueMap.set(produkId, {
        pembelian_id: id,

        produk_id: produkId,

        qty,

        harga,

        bruto,

        diskon,

        subtotal,
      });
    });

    const detailPayload = [...uniqueMap.values()];

    const cleanPayload = detailPayload.map(({ bruto, ...rest }) => rest);

    if (cleanPayload.length === 0) {
      throw new Error("Detail transaksi kosong");
    }

    /* =========================
       DELETE UNUSED
    ========================= */

    const produkIds = cleanPayload.map((i) => i.produk_id);

    const { error: deleteError } = await supabase
      .from("pembelian_detail")
      .delete()
      .eq("pembelian_id", id)
      .not("produk_id", "in", `(${produkIds.map((v) => `"${v}"`).join(",")})`);

    if (deleteError) {
      throw deleteError;
    }

    /* =========================
       UPSERT DETAIL
    ========================= */

    const { error: detailError } = await supabase.from("pembelian_detail").upsert(cleanPayload, {
      onConflict: "pembelian_id,produk_id",
    });

    if (detailError) {
      throw detailError;
    }

    /* =========================
       UPDATE STOK BARU
    ========================= */

    if (isInventoryProcessed) {
      for (const item of cleanPayload) {
        const qty = Number(item.qty || 0);

        const { data: produk } = await supabase.from("produk").select("stok").eq("id", item.produk_id).single();

        const stokLama = Number(produk?.stok || 0);

        const stokBaru = stokLama + qty;

        await supabase
          .from("produk")
          .update({
            stok: stokBaru,

            updated_at: new Date().toISOString(),
          })
          .eq("id", item.produk_id);

        /* =========================
           STOCK LEDGER
        ========================= */

        await createStockLedger({
          produk_id: item.produk_id,

          tipe: "MASUK",

          sumber: "EDIT_PEMBELIAN",

          ref_id: id,

          qty,

          stok_sebelum: stokLama,

          stok_sesudah: stokBaru,

          hpp_snapshot: Number(item.harga || 0),

          keterangan: "Edit Pembelian",
        });
      }
    }

    /* =========================
       RECOMPUTE HPP
    ========================= */

    if (isInventoryProcessed) {
      const uniqueProduk = [...new Set([...oldProdukIds, ...cleanPayload.map((i) => i.produk_id)])];

      for (const produk_id of uniqueProduk) {
        await recomputeHPP(produk_id);
      }
    }

    return {
      success: true,
    };
  } catch (err) {
    console.error("UPDATE PEMBELIAN ERROR:", err);

    return {
      success: false,

      error: err.message || "Gagal update pembelian",
    };
  }
}

/* =========================
   VOID
========================= */
export async function voidPembelian(id) {
  try {
    /* =========================
       CHECK
    ========================= */

    const current = await supabase
      .from("pembelian")
      .select(
        `
          is_void,
          status_pembelian
        `,
      )
      .eq("id", id)
      .single();

    if (current.data?.is_void) {
      throw new Error("Transaksi sudah VOID");
    }

    const oldStatus = current.data?.status_pembelian;

    const shouldRollbackInventory = oldStatus === "Selesai";

    /* =========================
       AMBIL DETAIL TERKAIT
    ========================= */

    const { data: detailData, error: detailError } = await supabase
      .from("pembelian_detail")
      .select(
        `
        produk_id,
        qty,
        harga
      `,
      )
      .eq("pembelian_id", id);

    if (detailError) {
      throw detailError;
    }

    /* =========================
       UPDATE VOID
    ========================= */

    const { error } = await supabase
      .from("pembelian")
      .update({
        is_void: true,

        status_pembelian: "Void",

        status: "Void",

        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("is_void", false);

    if (error) {
      throw error;
    }

    /* =========================
       ROLLBACK INVENTORY
    ========================= */

    if (shouldRollbackInventory) {
      for (const item of detailData || []) {
        const qty = Number(item.qty || 0);

        const { data: produk } = await supabase.from("produk").select("stok").eq("id", item.produk_id).single();

        const stokLama = Number(produk?.stok || 0);

        const stokBaru = Math.max(stokLama - qty, 0);

        await supabase
          .from("produk")
          .update({
            stok: stokBaru,

            updated_at: new Date().toISOString(),
          })
          .eq("id", item.produk_id);

        /* =========================
           STOCK LEDGER
        ========================= */

        await createStockLedger({
          produk_id: item.produk_id,

          tipe: "KELUAR",

          sumber: "VOID_PEMBELIAN",

          ref_id: id,

          qty,

          stok_sebelum: stokLama,

          stok_sesudah: stokBaru,

          hpp_snapshot: Number(item.harga || 0),

          keterangan: "Void Pembelian",
        });
      }

      /* =========================
         RECOMPUTE HPP
      ========================= */

      const uniqueProduk = [...new Set((detailData || []).map((i) => i.produk_id))];

      for (const produk_id of uniqueProduk) {
        await recomputeHPP(produk_id);
      }
    }

    return true;
  } catch (err) {
    console.error("VOID PEMBELIAN ERROR:", err);

    return false;
  }
}

/* =========================
   UPDATE STATUS
========================= */

export async function updateStatusPembelian(id, newStatus) {
  try {
    const allowedStatus = ["Pending", "Diproses", "Selesai", "Void"];

    if (!allowedStatus.includes(newStatus)) {
      throw new Error("Status tidak valid");
    }

    /* =========================
       CHECK CURRENT
    ========================= */

    const { data: current } = await supabase
      .from("pembelian")
      .select(
        `
          id,
          is_void,
          status_pembelian
        `,
      )
      .eq("id", id)
      .single();

    if (current?.is_void) {
      throw new Error("Transaksi VOID tidak dapat diubah");
    }

    const oldStatus = current?.status_pembelian;

    /* =========================
       UPDATE STATUS
    ========================= */

    const { data, error } = await supabase
      .from("pembelian")
      .update({
        status_pembelian: newStatus,

        status: newStatus,

        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("is_void", false)
      .select()
      .single();

    if (error) {
      throw error;
    }

    /* =========================
       INVENTORY PROCESS
    ========================= */

    const shouldProcessInventory = oldStatus !== "Selesai" && newStatus === "Selesai";

    if (shouldProcessInventory) {
      const { data: detailData, error: detailError } = await supabase
        .from("pembelian_detail")
        .select(
          `
          produk_id,
          qty,
          harga
        `,
        )
        .eq("pembelian_id", id);

      if (detailError) {
        throw detailError;
      }

      for (const item of detailData || []) {
        const qty = Number(item.qty || 0);

        if (qty <= 0) continue;

        const { data: produk } = await supabase
          .from("produk")
          .select(
            `
            stok
          `,
          )
          .eq("id", item.produk_id)
          .single();

        const stokLama = Number(produk?.stok || 0);

        const stokBaru = stokLama + qty;

        /* =========================
           UPDATE STOK
        ========================= */

        await supabase
          .from("produk")
          .update({
            stok: stokBaru,

            updated_at: new Date().toISOString(),
          })
          .eq("id", item.produk_id);

        /* =========================
           STOCK LEDGER
        ========================= */

        await createStockLedger({
          produk_id: item.produk_id,

          tipe: "MASUK",

          sumber: "PEMBELIAN",

          ref_id: id,

          qty,

          stok_sebelum: stokLama,

          stok_sesudah: stokBaru,

          hpp_snapshot: Number(item.harga || 0),

          keterangan: "Barang Masuk Pembelian",
        });
      }

      /* =========================
         RECOMPUTE HPP
      ========================= */

      const uniqueProduk = [...new Set((detailData || []).map((i) => i.produk_id))];

      for (const produk_id of uniqueProduk) {
        await recomputeHPP(produk_id);
      }
    }

    return {
      success: true,
      data,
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
   MASTER DATA
========================= */

export async function getSuppliers() {
  try {
    const { data, error } = await supabase
      .from("supplier")
      .select(
        `
          id,
          nama_supplier
        `,
      )
      .order("nama_supplier");

    if (error) {
      throw error;
    }

    return data || [];
  } catch (err) {
    console.error("GET SUPPLIER ERROR:", err);

    return [];
  }
}

export async function getProduk() {
  try {
    const { data, error } = await supabase
      .from("produk")
      .select(
        `
          id,
          nama_produk,
          hpp_avg,
          stok,
          satuan
        `,
      )
      .order("nama_produk");

    if (error) {
      throw error;
    }

    return (data || []).map((item) => ({
      id: item.id,

      nama_produk: item.nama_produk || "",

      harga_beli: Number(item.hpp_avg || 0),

      stok: Number(item.stok || 0),

      satuan: item.satuan || "",
    }));
  } catch (err) {
    console.error("GET PRODUK ERROR:", err);

    return [];
  }
}

/* =========================
   GENERATE PO
========================= */

export function generatePO() {
  const now = new Date();

  const yyyy = now.getFullYear();

  const mm = String(now.getMonth() + 1).padStart(2, "0");

  const dd = String(now.getDate()).padStart(2, "0");

  const timestamp = Date.now().toString().slice(-6);

  const random = Math.floor(Math.random() * 90 + 10);

  return `PO-${yyyy}${mm}${dd}-${timestamp}${random}`;
}
