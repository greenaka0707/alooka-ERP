-- SQL function untuk membuat transaksi penjualan secara atomik.
-- Jalankan ini di Supabase SQL Editor atau sebagai migration.

CREATE OR REPLACE FUNCTION sp_create_penjualan(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_header jsonb := COALESCE(p_payload - 'items', '{}');
  v_items jsonb := COALESCE(p_payload->'items', '[]'::jsonb);
  v_penjualan penjualan%ROWTYPE;
  v_item RECORD;
  v_stok_before numeric;
  v_stok_after numeric;
  v_hpp numeric;
  v_produk_id text;
  v_qty numeric;
  v_harga numeric;
  v_diskon numeric;
  v_subtotal numeric;
  v_header_subtotal numeric := 0;
  v_header_total numeric := 0;
  v_ongkir numeric := 0;
  v_bayar numeric := 0;
  v_sisa numeric := 0;
  v_no_invoice text := COALESCE(v_header->> 'no_invoice', '');
BEGIN
  IF jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'Item transaksi kosong';
  END IF;

  v_header := v_header || jsonb_build_object('status_order', COALESCE(v_header->> 'status_order', 'Pending'));
  v_header := v_header || jsonb_build_object('status', COALESCE(v_header->> 'status', 'BELUM LUNAS'));

  IF TRIM(v_no_invoice) = '' THEN
    RAISE EXCEPTION 'Nomor invoice wajib diisi';
  END IF;

  IF EXISTS (SELECT 1 FROM penjualan WHERE no_invoice = v_no_invoice) THEN
    RAISE EXCEPTION 'Nomor invoice sudah digunakan';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      SELECT item->> 'produk_id' AS pid,
             COUNT(*) AS cnt
      FROM jsonb_array_elements(v_items) AS t(item)
      GROUP BY item->> 'produk_id'
      HAVING COUNT(*) > 1
    ) x
  ) THEN
    RAISE EXCEPTION 'Item produk duplikat tidak diperbolehkan';
  END IF;

  v_ongkir := COALESCE((v_header->> 'ongkir')::numeric, 0);
  v_bayar := COALESCE((v_header->> 'bayar')::numeric, 0);

  INSERT INTO penjualan (
    no_invoice,
    tanggal,
    customer_id,
    sales_id,
    pembayaran,
    bank,
    status_order,
    jatuh_tempo,
    keterangan,
    subtotal,
    ongkir,
    total,
    bayar,
    sisa,
    status
  ) VALUES (
    v_no_invoice,
    NULLIF(v_header->> 'tanggal', '')::date,
    NULLIF(v_header->> 'customer_id', '')::text,
    NULLIF(v_header->> 'sales_id', '')::text,
    NULLIF(v_header->> 'pembayaran', '')::text,
    NULLIF(v_header->> 'bank', '')::text,
    v_header->> 'status_order',
    NULLIF(v_header->> 'jatuh_tempo', '')::date,
    NULLIF(v_header->> 'keterangan', '')::text,
    COALESCE((v_header->> 'subtotal')::numeric, 0),
    v_ongkir,
    COALESCE((v_header->> 'total')::numeric, 0),
    v_bayar,
    COALESCE((v_header->> 'sisa')::numeric, 0),
    v_header->> 'status'
  ) RETURNING * INTO v_penjualan;

  FOR v_item IN
    SELECT
      item->> 'produk_id' AS produk_id,
      COALESCE((item->> 'qty')::numeric, 0) AS qty,
      COALESCE((item->> 'harga')::numeric, 0) AS harga,
      COALESCE((item->> 'diskon')::numeric, 0) AS diskon,
      0::numeric AS subtotal
    FROM jsonb_array_elements(v_items) AS t(item)
  LOOP
    v_produk_id := TRIM(v_item.produk_id);

    IF v_produk_id = '' THEN
      RAISE EXCEPTION 'produk_id tidak boleh kosong';
    END IF;

    IF v_item.qty <= 0 THEN
      RAISE EXCEPTION 'Qty harus lebih dari 0 untuk produk %', v_produk_id;
    END IF;

    IF v_item.harga < 0 OR v_item.diskon < 0 THEN
      RAISE EXCEPTION 'Nilai item tidak valid untuk produk %', v_produk_id;
    END IF;

    SELECT
      stok,
      COALESCE(hpp_avg, harga_beli, 0)
    INTO
      v_stok_before,
      v_hpp
    FROM produk
    WHERE id = v_produk_id::uuid
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan: %', v_produk_id;
    END IF;

    IF v_stok_before < v_item.qty THEN
      RAISE EXCEPTION 'Stok tidak mencukupi untuk produk % (tersedia %)', v_produk_id, v_stok_before;
    END IF;

    v_subtotal := (v_item.qty * v_item.harga) - v_item.diskon;

    IF v_subtotal < 0 THEN
      RAISE EXCEPTION 'Subtotal tidak valid untuk produk %', v_produk_id;
    END IF;

    v_header_subtotal := v_header_subtotal + v_subtotal;

    v_stok_after := v_stok_before - v_item.qty;

    UPDATE produk
    SET stok = v_stok_after
    WHERE id = v_produk_id::uuid;

    INSERT INTO penjualan_detail (
      penjualan_id,
      produk_id,
      qty,
      harga,
      diskon,
      subtotal,
      hpp_snapshot
    ) VALUES (
      v_penjualan.id,
      v_produk_id,
      v_item.qty,
      v_item.harga,
      v_item.diskon,
      v_subtotal,
      v_hpp
    );

    INSERT INTO stock_ledger (
      tanggal,
      produk_id,
      tipe,
      sumber,
      ref_id,
      qty,
      stok_sebelum,
      stok_sesudah,
      hpp_snapshot,
      no_ref,
      keterangan
    ) VALUES (
      now(),
      v_produk_id,
      'KELUAR',
      'PENJUALAN',
      v_penjualan.id,
      v_item.qty,
      v_stok_before,
      v_stok_after,
      v_hpp,
      v_penjualan.no_invoice,
      CONCAT('Penjualan ', v_penjualan.id)
    );
  END LOOP;

  v_header_total := v_header_subtotal + v_ongkir;
  v_sisa := GREATEST(v_header_total - v_bayar, 0);

  UPDATE penjualan
  SET
    subtotal = v_header_subtotal,
    total = v_header_total,
    bayar = v_bayar,
    sisa = v_sisa,
    status = CASE
      WHEN v_sisa <= 0 THEN 'LUNAS'
      ELSE 'BELUM LUNAS'
    END
  WHERE id = v_penjualan.id;

  SELECT *
  INTO v_penjualan
  FROM penjualan
  WHERE id = v_penjualan.id;

  RETURN to_jsonb(v_penjualan);
END;
$$;
