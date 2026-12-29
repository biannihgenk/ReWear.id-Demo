# Catatan keputusan · Phase 01

| Keputusan                                                    | Alasan dan konsekuensi                                                                                                                                                                                |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Satu repo npm dengan App Router, React dan TypeScript strict | Berbagi RDS dan model sesi. Tidak ada layanan backend terpisah yang perlu dioperasikan.                                                                                                               |
| LocalStorage melalui satu adapter kecil                      | Mudah diuji, tahan refresh pada origin yang sama. Peramban dapat menolak akses atau mengubah nilai. Jangan percaya peran ini untuk otorisasi.                                                         |
| Rute eksplisit dan satu RoleShell                            | Setiap rute siap berkembang sendiri. Tautan pada indeks hanya memverifikasi navigasi. Belum ada akun atau pergantian sesi lengkap.                                                                    |
| Phosphor React menggantikan usulan Lucide                    | Brief desain lebih baru memilih Phosphor. Impor per ikon dan per lingkungan. Komponen native dan CSS cukup untuk fase ini.                                                                            |
| Papan pertama memandu palet dan Manrope                      | Forest dan emas konsisten. Teal untuk teks diperdalam. Ilustrasi diambil dari papan kedua melalui bingkai CSS. Masih memerlukan ekspor terpisah.                                                      |
| Tarif komisi tunggal                                         | Proposal, BMC dan brief mendukung 10% atas jasa selesai. Perhitungan transaksi ditunda sampai fase konektivitas.                                                                                      |
| Playwright Core dan Chrome lokal                             | QA dapat diulang tanpa mengunduh binari browser ke proyek. Memerlukan instalasi Chrome lokal untuk smoke test.                                                                                        |
| ESLint 9.39.5 untuk kompatibilitas                           | npm menandai seri ini sudah tidak didukung. eslint-plugin-react pada rangkaian eslint-config-next yang terpasang menyatakan kompatibilitas sampai seri 9. Evaluasi migrasi saat peer dependency siap. |
| Node 22.18+                                                  | Memungkinkan pengujian langsung modul TypeScript dengan node:test tanpa transpiler pengujian. Verifikasi awal dilakukan pada Node 26.10.0.                                                            |

## Keputusan tertunda

- **Produk** perlu konfirmasi urutan POV juri, nama demo, metode pengiriman, titik validasi kain dan status sengketa.
- **Bisnis** perlu menyelaraskan akses AI tanpa batas pada BMC dengan kuota harian dan top-up pada proposal. Harga, manfaat, pembulatan, pengembalian, jaminan revisi, lisensi templat dan aturan poin masih terbuka.
- **Desain** menunggu Figma, versi master logo, favicon resmi, pilihan teal dan font. Belum ada keputusan navigasi final.
- **Operasi** memerlukan penilaian biaya, privasi pengguna muda, izin data, penyedia layanan, pemisahan data dan keamanan sebelum penggunaan komersial. Tidak ada vendor atau deployment aktif.

## Phase 03B

Satu transaksi IndexedDB mengonsumsi ID checkout dan menyimpan harga beserta pilihan desain. Status, pembayaran, ulasan dan komisi berbagi satu model lintas peran. Saldo dan notifikasi diturunkan dari catatan tersebut. Konfirmasi memakai dialog native dengan dukungan Escape. Status pesanan diumumkan lewat judul agar umpan balik tidak menutupi tombol persetujuan di layar kecil.

## Phase 04A

Portal memakai snapshot IndexedDB dan transisi yang sama dengan Buyer. Tidak ada salinan antrean atau saldo terpisah. Profil demo berlaku lokal dan tidak menyediakan autentikasi. Checklist pemeriksaan dan keputusan disimpan dalam peristiwa pesanan. Dialog penolakan menjaga alasan dan tombol tetap terlihat pada layar kecil.

## Phase 04B

Satu snapshot IndexedDB menyimpan aktivitas Nara dan Studio Perca. Migrasi menambahkan data contoh sekali dengan penanda versi di `commerce.business`. Pembaruan menggunakan transaksi baca-tulis, BroadcastChannel dan pemuatan ulang saat tab mendapat fokus. `commerceTransaction` tersedia untuk integrasi Admin berikutnya. Peran demo tanpa autentikasi hanya untuk simulasi lokal.

## Phase 05 · Paket demo

Free memiliki 5 kredit. Premium meneruskan hak Plus dengan 20 kredit dan Ultra tidak membatasi penggunaan. Nominal aktivasi Rp25.000 dan Rp50.000 adalah asumsi simulasi dalam `src/config/business.ts`. Tidak ada tagihan otomatis. Aktivasi dan penjualan awal merupakan data fiktif. Pergantian peran bukan autentikasi.

## Percakapan · 06.2

Simpan foto JPEG, ID pesan yang dibalas dan tahap dokumentasi bersama pesan di IndexedDB. Kotak masuk serta linimasa membaca data yang sama. Migrasi satu kali mempertahankan percakapan lama dan tidak menambah transaksi.
