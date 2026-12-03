-- Dijalankan otomatis di akhir setiap load. Semua waktu UTC.
-- Schema raw berisi salinan dari dlt. Hasil olahan kami ditaruh di schema mart.
CREATE SCHEMA IF NOT EXISTS mart;

-- Lokasi lama sales_per_day sebelum ada schema mart.
DROP TABLE IF EXISTS raw.sales_per_day;

-- paid_order_count memakai status yang sama dengan gross_revenue (paid dan shipped).
CREATE OR REPLACE TABLE mart.sales_per_day AS
SELECT
    CAST(timezone('UTC', created_at) AS DATE)                                       AS sale_date,
    COUNT(*) FILTER (WHERE status <> 'cancelled')                                   AS order_count,
    COALESCE(SUM(price * qty) FILTER (WHERE status IN ('paid', 'shipped')), 0)      AS gross_revenue,
    COUNT(*) FILTER (WHERE status IN ('paid', 'shipped'))                           AS paid_order_count
FROM raw.orders
GROUP BY 1
ORDER BY 1;

-- Gabungan dua sumber: order_ref dari KirimCepat berisi orders.id dalam bentuk teks.
-- LEFT JOIN: order yang belum punya shipment tetap muncul, kolom shipment kosong (NULL).
CREATE OR REPLACE TABLE mart.order_shipments AS
SELECT
    o.id            AS order_id,
    o.customer,
    o.item,
    o.qty * o.price AS order_total,
    o.status        AS order_status,
    s.shipment_id,
    s.courier,
    s.status        AS shipment_status,
    s.dispatched_at
FROM raw.orders AS o
LEFT JOIN raw.shipments AS s
    ON TRY_CAST(s.order_ref AS BIGINT) = o.id
ORDER BY o.id;
