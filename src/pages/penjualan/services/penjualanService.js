import { supabase } from "../../../services/supabase";

/* =========================
   GET PENJUALAN
========================= */

export async function getPenjualan({ page = 1, perPage = 10, search = "", status = "Semua", startDate = "", endDate = "", sortField = "tanggal", sortDirection = "desc" } = {}) {
  try {
    let query = supabase.from("penjualan").select(
      `
          *,
          customer:customer_id (
            id,
            nama_customer
          ),
          sales:sales_id (
            id,
            nama_sales
          )
        `,
      {
        count: "exact",
      },
    );

    /* SEARCH */

    if (search) {
      query = query.ilike("no_invoice", `%${search}%`);
    }

    /* STATUS */

    if (status && status !== "Semua") {
      query = query.or(`status_order.eq.${status},status_order.is.null`);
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
    console.error("GET PENJUALAN ERROR:", err);

    return {
      data: [],
      count: 0,
    };
  }
}

/* =========================
   GET DETAIL
========================= */

export async function getDetailPenjualan(id) {
  try {
    const { data, error } = await supabase
      .from("penjualan")
      .select(
        `
          *,
          customer:customer_id (
            id,
            nama_customer
          ),
          sales:sales_id (
            id,
            nama_sales
          ),
          penjualan_detail!penjualan_detail_penjualan_id_fkey (
            id,
            produk_id,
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
    console.error("GET DETAIL PENJUALAN ERROR:", err);

    return null;
  }
}

/* =========================
   CREATE
========================= */

export async function createPenjualan(payload) {
  try {
    const validatedPayload = validatePenjualanPayload(payload);

    const { data, error } = await supabase.rpc("sp_create_penjualan", {
      p_payload: validatedPayload,
    });

    if (error) {
      throw error;
    }

    return {
      success: true,
      data: data || null,
    };
  } catch (err) {
    console.error("CREATE PENJUALAN ERROR:", err);

    return {
      success: false,
      error: err?.message || "Gagal menyimpan penjualan.",
    };
  }
}

function validatePenjualanPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Payload tidak valid");
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new Error("Item transaksi kosong");
  }

  return payload;
}

/* =========================
   UPDATE
========================= */

export async function updatePenjualan(id, payload) {
  try {
    const { items, ...header } = payload;

    header.status_order = header.status_order || header.status_pengiriman || "Pending";
    delete header.status_pengiriman;

    /* VALIDASI ITEM */

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new Error("Item transaksi kosong");
    }

    /* =========================
       UPDATE HEADER
    ========================= */

    const { error: headerError } = await supabase.from("penjualan").update(header).eq("id", id);

    if (headerError) {
      throw headerError;
    }

    /* =========================
       UPSERT DETAIL
    ========================= */

    const uniqueMap = new Map();

    items.forEach((item) => {
      const key = item.produk_id;

      if (!key) return;

      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, {
          penjualan_id: id,

          produk_id: item.produk_id,

          qty: Number(item.qty || 0),

          harga: Number(item.harga || 0),

          diskon: Number(item.diskon || 0),

          subtotal: Number(item.subtotal || 0),
        });
      }
    });

    const detailPayload = [...uniqueMap.values()];

    console.log("UPDATE DETAIL PAYLOAD:", detailPayload);

    if (detailPayload.length === 0) {
      throw new Error("Detail transaksi kosong");
    }

    /* DELETE DETAIL NOT USED */

    const produkIds = detailPayload.map((i) => i.produk_id);

    const { error: deleteError } = await supabase
      .from("penjualan_detail")
      .delete()
      .eq("penjualan_id", id)
      .not("produk_id", "in", `(${produkIds.map((v) => `"${v}"`).join(",")})`);

    if (deleteError) {
      throw deleteError;
    }

    /* UPSERT */

    const { error: detailError } = await supabase.from("penjualan_detail").upsert(detailPayload, {
      onConflict: "penjualan_id,produk_id",
    });

    if (detailError) {
      throw detailError;
    }

    return {
      success: true,
    };
  } catch (err) {
    console.error("UPDATE PENJUALAN ERROR:", err);

    return {
      success: false,
      error: err.message,
    };
  }
}

/* =========================
   VOID
========================= */

export async function voidPenjualan(id) {
  try {
    const { error } = await supabase
      .from("penjualan")
      .update({
        is_void: true,

        status_order: "Void",

        status: "Void",
      })
      .eq("id", id);

    if (error) {
      throw error;
    }

    return true;
  } catch (err) {
    console.error("VOID PENJUALAN ERROR:", err);

    return false;
  }
}

/* =========================
   UPDATE STATUS
========================= */

export async function updateStatusPenjualan(id, newStatus) {
  try {
    /* =========================
       BLOCK VOID
    ========================= */

    const current = await supabase.from("penjualan").select("is_void").eq("id", id).single();

    if (current.data?.is_void) {
      throw new Error("Transaksi VOID tidak dapat diubah");
    }

    /* =========================
       UPDATE
    ========================= */

    const { data, error } = await supabase
      .from("penjualan")
      .update({
        status_order: newStatus,

        status: newStatus,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return {
      success: true,
      data,
    };
  } catch (err) {
    console.error("UPDATE STATUS ERROR:", err);

    return {
      success: false,
      error: err.message,
    };
  }
}

/* =========================
   MASTER DATA
========================= */

export async function getCustomers() {
  try {
    const { data, error } = await supabase
      .from("customer")
      .select(
        `
          id,
          nama_customer
        `,
      )
      .order("nama_customer");

    if (error) {
      throw error;
    }

    return data || [];
  } catch (err) {
    console.error("GET CUSTOMER ERROR:", err);

    return [];
  }
}

export async function getSales() {
  try {
    const { data, error } = await supabase
      .from("sales")
      .select(
        `
          id,
          nama_sales
        `,
      )
      .order("nama_sales");

    if (error) {
      throw error;
    }

    return data || [];
  } catch (err) {
    console.error("GET SALES ERROR:", err);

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
          harga_jual,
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

      harga_jual: Number(item.harga_jual || 0),

      stok: Number(item.stok || 0),

      satuan: item.satuan || "",
    }));
  } catch (err) {
    console.error("GET PRODUK ERROR:", err);

    return [];
  }
}

/* =========================
   GENERATE INVOICE
========================= */

export function generateInvoice() {
  const now = new Date();

  const yyyy = now.getFullYear();

  const mm = String(now.getMonth() + 1).padStart(2, "0");

  const dd = String(now.getDate()).padStart(2, "0");

  const timestamp = Date.now().toString().slice(-6);

  return `INV-${yyyy}${mm}${dd}-${timestamp}`;
}
