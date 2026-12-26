# Kontrak API usulan

Belum ada endpoint aplikasi atau server transaksi. Saat ini UI memakai read dan save dari repository sesi. Spesifikasi ini memberi batas untuk integrasi mendatang.

| Metode dan jalur            | Operasi                                                       | Akses                                                    |
| --------------------------- | ------------------------------------------------------------- | -------------------------------------------------------- |
| GET /v1/makers              | Cari mitra terverifikasi berdasarkan layanan, area dan kursor | Profil publik terbatas                                   |
| POST /v1/designs            | Simpan referensi pakaian, preferensi dan template opsional    | Buyer pemilik berkas dan hak pakai                       |
| POST /v1/orders             | Kunci penawaran valid untuk desain                            | Buyer pemilik desain                                     |
| GET /v1/orders              | Daftar berdasarkan status dan kursor                          | Hanya milik buyer, mitra terkait, atau admin dengan izin |
| GET /v1/orders/{id}         | Rincian, rincian harga dan riwayat                            | Periksa akses objek                                      |
| POST /v1/orders/{id}/events | Kirim aksi dengan expectedVersion dan alasan jika perlu       | Sesuai aktor dan transisi                                |
| GET /v1/me/credits          | Paket, saldo dan riwayat                                      | Pengguna sendiri                                         |
| GET /v1/admin/settlements   | Rekonsiliasi komisi berdasarkan periode                       | Izin keuangan yang diaudit                               |

## Pembuatan pesanan

Contoh permintaan dengan sesi terautentikasi dan kunci unik klien.

```http
POST /v1/orders
Content-Type: application/json
Idempotency-Key: demo-create-001

{"designId":"d_41","revision":2,"serviceId":"s_3","quoteId":"q_9"}
```

Contoh HTTP 201 saat penawaran berlaku.

```json
{
  "data": {
    "id": "o_27",
    "status": "requested",
    "version": 1,
    "currency": "IDR",
    "sewingFee": 250000,
    "materials": 0,
    "shipping": 0,
    "total": 250000
  }
}
```

Contoh aksi mitra `{"action":"accept","expectedVersion":1}` menghasilkan HTTP 200 dengan status accepted dan versi 2. Versi lama menghasilkan HTTP 409.

```json
{
  "error": {
    "code": "VERSION_CONFLICT",
    "message": "Pesanan sudah berubah. Muat ulang untuk melihat status terbaru.",
    "requestId": "r_11"
  }
}
```

## Aturan transport dan validasi

- Validasi skema, tipe, panjang, enum, kepemilikan, kuota, masa berlaku penawaran serta kelayakan layanan. Hitung nominal di server. Identitas dan izin berasal dari sesi server. Abaikan peran demo untuk akses nyata.
- 400 untuk format rusak, 401 tanpa sesi, 403 tanpa izin, 404 objek tidak tersedia, 409 konflik, 422 validasi bisnis, 429 pembatasan frekuensi, 5xx kegagalan internal. Gunakan amplop error di atas tanpa stack trace.
- Daftar menerima cursor opak dan limit usulan 20 hingga maksimum 100. Urutkan berdasarkan createdAt lalu id. Kembalikan `{"data":[],"page":{"nextCursor":null}}` saat habis.
- Buat pesanan, aksi perubahan status dan pembayaran memerlukan Idempotency-Key. Kunci sama untuk aktor, operasi dan muatan sama mengembalikan hasil sebelumnya. Muatan berbeda menghasilkan konflik. Simpan hasil, peristiwa dan perubahan versi secara atomik. Verifikasi notifikasi penyedia dan deduplikasi ID peristiwa sebelum mencatat uang.
