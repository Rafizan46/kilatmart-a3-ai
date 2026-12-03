# KilatMart A3: ELT dengan dlt dan DuckDB

Orders dari PostgreSQL dan shipments dari mock KirimCepat masuk ke DuckDB (`data/analytics.duckdb`, dataset `raw`, salinan dari dlt), lalu `pipeline/transform.sql` membuat schema `mart`: `mart.order_shipments` (orders digabung dengan shipments lewat `order_ref` = `orders.id`) dan `mart.sales_per_day`.

## Jalankan

Butuh Docker Desktop menyala dan memori sekitar 4 GB. Port host 5433 (Postgres) dan 8001 (mock) harus kosong.

```
docker compose up -d --build
docker compose logs pipeline
```

Pipeline jalan sekali lalu berhenti (`restart: "no"`). Log yang dicek ada dua baris: `ROWS_THIS_RUN` (baris yang ditarik run itu) dan `TOTAL_ROWS` (isi tabel). Exit code bukan bukti.

Hasil full load (`bukti/08-full-load.txt`): `ROWS_THIS_RUN` berisi `orders` 5 dan `shipments` 3. `TOTAL_ROWS` berisi `raw.orders` 5, `raw.shipments` 3, `mart.sales_per_day` 3, `mart.order_shipments` 5.

## Incremental

```
docker compose exec db psql -U kilatmart -d kilatmart -c "insert into orders (customer, item, qty, price, status) values ('Budi', 'Kopi', 2, 50000, 'paid')"
docker compose run --rm pipeline
```

Hasil (`bukti/09-incremental.txt`): `ROWS_THIS_RUN` berisi `orders: 1` dan `shipments: 3`. `TOTAL_ROWS` berisi `raw.orders` 6, `raw.shipments` 3, `mart.sales_per_day` 4, `mart.order_shipments` 6. `shipments` ikut ditarik penuh (3) di setiap run karena mock tidak punya cursor, tapi totalnya tetap 3 (`merge` dengan `primary_key`).

## Lihat hasil

```
docker compose run --rm pipeline python -c "import duckdb; print(duckdb.connect('/data/analytics.duckdb', read_only=True).sql('select * from mart.order_shipments').fetchall())"
docker compose run --rm pipeline python -c "import duckdb; print(duckdb.connect('/data/analytics.duckdb', read_only=True).sql('select * from mart.sales_per_day').fetchall())"
```

## Percobaan A

Tambah kolom `promo_code` di source: prediksi, perintah, dan hasil ada di `percobaan-a.md` (log run baru di `bukti/10-percobaan-a.txt`).

## Membangun deck

```
npm install --prefix <folder di luar repo> pptxgenjs@3.12.0
NODE_PATH=<folder>/node_modules node deck/build-deck.js
```

Lalu ekspor ke PDF dari PowerPoint (Save As PDF). `node_modules` tidak ikut di-commit.

## Ulang dari nol

```
docker compose down -v
```

Lalu hapus isi folder `data/`. Seed Postgres hanya jalan kalau volume masih kosong.

## Isi

| Folder | Isi |
|---|---|
| `seed/` | `orders.sql` (skema dan 5 order), `stock.sql` (data contoh, tidak dipakai pipeline) |
| `mock-kirimecepat/` | REST partner, header `X-API-Key`, lihat README di dalamnya |
| `pipeline/` | `pipeline.py` (dlt), `transform.sql`, Dockerfile |
| `percobaan-a.md` | failure experiment: prediksi dan hasil |
| `bukti/` | 01-06 run 24 Nov (transform lama, `sales_per_day` masih di `raw`), 07-10 run 27 Nov (API, full load, incremental, percobaan A dengan transform baru) |
| `deck/` | deck 11 slide (`.pptx` dan `.pdf`), `build-deck.js`, `img/` (logo, foto anggota) |
| `demo.md` | skrip demo, video cadangan, daftar cek submit |

Image: `postgres:16`, `python:3.12-slim`, `dlt[duckdb]==1.32.0`.
