# Skrip demo, video cadangan, dan daftar cek submit

Deck ada di `deck/kilatmart-a3-deck.pptx` dan `deck/kilatmart-a3-deck.pdf` (komponen asli, catatan pembicara per slide ada di panel notes). Dibangun ulang dengan `deck/build-deck.js`.

## Waktu presentasi: 7 menit, dipotong paksa di 7.00

| Menit | Slide | Usulan pembicara |
|---|---|---|
| 0.00-0.25 | 1-2: sampul, masalah | Story |
| 0.25-1.05 | 3-4: tugas A3, arsitektur | Story |
| 1.05-2.45 | 5-7: dua sumber, full load dan incremental, join | Faqih |
| 2.45-3.35 | 8-9: percobaan kolom baru | Experiment |
| 3.35-4.00 | 10-11: kesimpulan, demo dan AI disclosure | Story |
| 4.00-7.00 | Demo langsung, 3 menit | Pipeline dan Faqih |

Pembicara hanya usulan. Faqih tidak bisa ditanya setelah Selasa, jadi anggota lain harus bisa menjelaskan slide 5-7 dari catatan pembicara.

## Demo langsung, 3 menit

Siapkan sebelum maju: Docker Desktop menyala, `data/` kosong, `docker compose down -v` sudah dijalankan, image sudah di-build sekali (supaya tidak menunggu unduhan).

Langkah 1, full load (slide 6):

```
docker compose up -d --build
docker compose logs pipeline
```

Yang disebut dengan suara: baris `ROWS_THIS_RUN` berisi orders 5 dan shipments 3, baris `TOTAL_ROWS` berisi `raw.orders` 5, `raw.shipments` 3, `mart.sales_per_day` 3, `mart.order_shipments` 5. Itu full load (`bukti/08-full-load.txt`).

Langkah 2, incremental dan join (slide 6 dan 7):

```
docker compose exec db psql -U kilatmart -d kilatmart -c "insert into orders (customer, item, qty, price, status) values ('Budi', 'Kopi', 2, 50000, 'paid')"
docker compose run --rm pipeline
docker compose run --rm pipeline python -c "import duckdb; print(duckdb.connect('/data/analytics.duckdb', read_only=True).sql('select order_id, customer, courier from mart.order_shipments').fetchall())"
```

Yang disebut: `ROWS_THIS_RUN` berisi orders 1 dan shipments 3, `TOTAL_ROWS` `raw.orders` 6 dan `mart.order_shipments` 6. Itu incremental. Query terakhir menunjukkan 6 order: order 1, 2, dan 5 punya kurir, order 3, 4, dan 6 (Budi, baru) kosong (`None`). Itu join (`bukti/09-incremental.txt`).

Langkah 3, kolom baru di source (slide 8 dan 9):

```
docker compose exec db psql -U kilatmart -d kilatmart -c "alter table orders add column promo_code text"
docker compose run --rm pipeline
docker compose exec db psql -U kilatmart -d kilatmart -c "insert into orders (customer, item, qty, price, status, promo_code) values ('Citra', 'Teh', 1, 30000, 'paid', 'HEMAT10')"
docker compose run --rm pipeline
docker compose run --rm pipeline python -c "import duckdb; print(duckdb.connect('/data/analytics.duckdb', read_only=True).sql('select id, customer, promo_code from raw.orders order by id').fetchall())"
```

Yang disebut: setelah ALTER, `ROWS_THIS_RUN` hanya berisi shipments 3 (tidak ada order) dan `raw.orders` tetap 6. Setelah insert Citra, orders 1 ditarik, `raw.orders` 7, dan kolom `promo_code` ada: order 1 sampai 6 `None`, Citra `HEMAT10` (`bukti/10-percobaan-a.txt`).

Kalau waktu tidak cukup, lewati run tahap 1 di langkah 3 (ALTER lalu run), jalankan ALTER dan insert Citra sekaligus sebelum run, dan sebut bahwa hasil tahap 1 ada di slide 9. Waktu terukur: run incremental 4 detik, full load 200 detik termasuk build image pertama kali.

Kalau macet, pakai video cadangan. Jangan memperbaiki di depan kelas.

## Video cadangan, maksimal 2 menit

Rekam layar terminal, tanpa suara internet. Urutan sama dengan demo, 3 langkah: `up` dan log full load, insert order Budi dan run kedua dengan query join, lalu ALTER, run, insert Citra, run, dan query `promo_code`. Putar dari file lokal.

## Walkthrough kode, 5 menit (untuk anggota lain)

1. `docker-compose.yml`: tiga service, healthcheck, pipeline `restart: "no"`.
2. `seed/orders.sql`: skema dan 5 order.
3. `mock-kirimecepat/app.py`: 401 tanpa key.
4. `pipeline/pipeline.py`: dua resource dan `merge`.
5. `pipeline/transform.sql` (termasuk `mart.order_shipments`, join orders dan shipments) dan `percobaan-a.md`.

## Daftar cek submit (belum ada yang saya kerjakan di sini)

| Hal | Status |
|---|---|
| Isi nama kelompok di sampul slide 1 | selesai, foto, nama, dan NIM di slide 1 |
| Isi link repo di slide 11 | selesai, `github.com/FaqihMSY/kilatmart-a3-ai`. Repo private: tambahkan dosen dan tim sebagai collaborator |
| Ekspor deck ke PDF | selesai, `deck/kilatmart-a3-deck.pdf`, tim perlu cek |
| Tim cek deck v2 (11 slide) | belum |
| Video cadangan | belum direkam |
| Uji clone bersih di laptop demo | belum |
| Konfirmasi lima atau empat orang ke dosen | belum |
| Cek tanggal submit dan presentasi | belum, rencana menulis 26 Oktober dan 1 November |
| Submit PDF dan link repo lewat MS Teams | belum |
| Pernyataan AI di slide 11 cocok dengan alat yang dipakai seluruh anggota | belum dicek, saya hanya menulis penggunaan Claude Code |
