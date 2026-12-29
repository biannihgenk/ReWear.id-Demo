# Pengalaman demo

## Alur yang berfungsi

1. Buka /demo tanpa akun. Pilih Buyer, Fashion Maker atau Administrator. Setiap pilihan menampilkan identitas fiktif dan peran.
2. Buyer dapat mencoba pemesanan. Mitra dapat menangani pesanan. Admin Demo dapat memantau transaksi, membuka detail pesanan dan menindaklanjuti sengketa. Peran tersimpan saat halaman dibuka termasuk lewat URL langsung.
3. Pakai Ganti peran untuk berpindah langsung, atau kembali ke gateway melalui logo. Periksa nama terakhir, muat ulang lalu buka peran lain. Data disimpan di browser dengan origin yang sama tanpa masa kedaluwarsa otomatis.
4. Pilih Reset. Batal atau Escape menutup dialog. Reset menghapus perubahan dan memulihkan seluruh ekosistem demo di browser ini. Akses diblokir, data rusak dan kegagalan menyimpan menghasilkan pemberitahuan. Navigasi tetap bisa digunakan.

## Skenario bersama

Nara dan Studio Perca langsung aktif sesuai pilihan peran. Data awal berisi 12 identitas pelanggan, enam mitra, dan 24 pesanan. Sembilan pesanan menghubungkan dua peran utama. RW-104 menunggu validasi, RW-105 menunggu persetujuan Buyer dan RW-106 sedang dijahit. RW-111 memiliki tiket garansi. Gunakan satu browser dan origin yang sama. Hindari data pribadi.

## Buyer · Phase 03A

- Beranda menampilkan pilihan berdasarkan konsep terakhir. Inspirasi memuat pencarian, kategori, harga, gaya dan detail desain. Simulasi pembukaan premium memberi akses sekali dan menyimpan template.
- Studio menerima 1–4 foto JPG, PNG atau WebP hingga 8 MB per foto dan menyediakan delapan contoh pakaian. Lima desain kurasi dapat dibuka tanpa kredit. Mode lokal meminta konfirmasi isi foto unggahan. Mode Analisis Gemini memeriksa semua foto dalam satu kisi dan menyimpan rekomendasi untuk digunakan kembali. Arahan dicatat bersama konsep. Satu konsep memakai satu kredit. Nara mulai dengan sembilan kredit tersisa pada paket Plus. Harga dan kuota hanya data contoh.
- IndexedDB `rewear.demo.buyer` menyimpan draf, salinan foto lokal berukuran maksimal 960 px, hak akses, favorit, saldo dan riwayat. Pencatatan konsep dan debit kredit berada dalam satu transaksi. Profil menghubungkan ke peran lain dan portofolio.
- Aset WebP siap demo di `public/buyer` mencakup satu hero, sembilan foto desain, empat editorial, tiga pakaian awal, tiga detail bahan dan tiga potret mitra. Seluruhnya hasil generasi baru. Potret, rating, perkiraan harga jasa dan portofolio adalah contoh sampai mitra memberikan materi asli. Gambar sesudah adalah referensi sementara hingga integrasi AI. Logo header masih menggunakan papan identitas.

## Buyer · Phase 03B

Dari hasil Studio pilih Lihat penjahit lokal, pilih mitra, lalu pesan. Di Checkout pilih penyerahan dan periksa biaya. Setelah bayar simulasi, buka Lacak pesanan. Untuk Studio Perca, buka tautan ke portal dari detail pesanan. Mitra lain memakai bantuan simulasi. Coba revisi, kirim pola baru, lalu setujui dan lanjutkan sampai penerimaan. Beri ulasan dan cek Eco-Points melalui Profil. Pengaduan hanya dicatat di perangkat ini.

Tambahan 18 WebP lokal siap demo mencakup empat atelier, satu potret, enam pakaian awal, katun, pemeriksaan, jahitan, kemasan dan tiga ilustrasi. Seluruh 41 gambar Buyer merupakan visual generatif untuk demo. Portofolio dan foto proses bersifat ilustratif. Hasil akhir menggunakan kembali desain katalog pilihan dan revisi ditampilkan sebagai teks.

## Fashion Maker · Phase 04B

Di portal, validasi pesanan, periksa Tech-Pack, catat penerimaan dan periksa kain. Tunggu persetujuan pola terbaru. Setelah serah terima, Buyer mengonfirmasi penerimaan dan dapat menulis ulasan. Periksa saldo dan transaksi di Dompet, lalu kelola profil, portofolio, respons ulasan, tiket serta promosi. Semua operasi bersifat simulasi lokal.

Sembilan WebP tambahan di `public/buyer` mencakup dua potret dan dua atelier mitra, pasangan foto transformasi Rompi Hutan, kampanye, pengerjaan dan dompet. Aset generatif siap untuk demo. Sembilan WebP terdahulu di `public/partner` tetap tersedia. SVG Tech-Pack adalah estimasi dan memerlukan pemeriksaan fisik sebelum produksi.

## Administrator · Phase 05

Buka /admin pada origin yang sama. Cari RW-105 dengan Ctrl+K atau ⌘K, lalu setujui pola dari Buyer dan lihat kronologinya berubah. Coba kurasi Jas Budi, periksa marketplace Buyer dan tinjau audit. Unduh CSV keuangan sesuai filter. Visual Dampak Sirkular menggunakan ilustrasi lokal hasil ImageGen (`public/buyer/impact.webp`). Jumlah pakaian merupakan estimasi dari foto masukan pesanan selesai.

## Studio & Tech-Pack · 06.1

Kemeja batik dan kaos polos adalah contoh lokal hasil ImageGen. Dari hasil desain, buka konsultasi Studio Perca. Chat berpindah ke pesanan setelah pembayaran simulasi. Mitra dapat mengoreksi Tech-Pack hingga pemeriksaan dikirim. Buyer menyetujui versi yang diajukan atau meminta revisi. Skema depan, belakang dan panel hanya acuan. Unduhan HTML menyertakan foto. Gunakan Cetak untuk PDF.

## Pesanan & chat · 06.2

Percakapan merujuk pada desain selama konsultasi dan berpindah ke pesanan saat checkout dengan Studio Perca. Catatan progres muncul pada tahap yang aktif saat dikirim. Persetujuan dan revisi tetap dilakukan dari detail pesanan.
