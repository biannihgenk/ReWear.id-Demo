# Pengalaman demo

## Alur yang berfungsi

1. Buka /demo tanpa akun. Pilih Buyer, Fashion Maker atau Administrator. Setiap pilihan menampilkan identitas fiktif dan peran.
2. Buyer dapat mencoba pemesanan. Mitra dapat menangani pesanan. Halaman Admin masih berupa pratinjau. Peran tersimpan saat halaman dibuka termasuk lewat URL langsung.
3. Pakai Ganti peran untuk berpindah langsung, atau kembali ke gateway melalui logo. Periksa nama terakhir, muat ulang lalu buka peran lain. Data disimpan di browser dengan origin yang sama tanpa masa kedaluwarsa otomatis.
4. Pilih Reset. Batal atau Escape menutup dialog. Reset menghapus pilihan peran serta data Buyer di browser ini. Akses diblokir, data rusak dan kegagalan menyimpan menghasilkan pemberitahuan. Navigasi tetap bisa digunakan.

## Skenario mendatang

Identitas fiktif pada seed ialah Nara, Studio Perca, dan Admin Demo. Ketiganya memakai satu sesi lokal. Reset memulihkan pilihan peran awal.

Nara memilih jaket denim contoh dan pratinjau modifikasi. Ia mengirim pesanan Rp250.000 untuk jasa jahit Studio Perca. Mitra melihat ID yang sama, memeriksa kain, menerima lalu memperbarui pengerjaan. Nara memantau dan mengonfirmasi penerimaan. Admin memeriksa jejak peristiwa dan komisi Rp25.000. Ulangi dengan kain tidak layak dan pastikan tidak ada komisi. Reset dengan persetujuan harus mengembalikan seluruh skenario demo ke seed versi awal.

Pembayaran, pengiriman dan AI dalam skenario perlu label simulasi. Studio dan pembukaan template pada Phase 03A berjalan sebagai simulasi. Identitas demo tidak memberi otorisasi. Jangan memasukkan data pribadi. Tidak ada sinkronisasi antarperangkat. Untuk beberapa perangkat kelak perlukan sesi bersama di server dengan izin terbatas, isolasi dari produksi, versi peristiwa dan pemulihan ketika sambungan terputus.

## Buyer · Phase 03A

- Beranda menampilkan pilihan berdasarkan konsep terakhir. Inspirasi memuat pencarian, kategori, harga, gaya dan detail desain. Simulasi pembukaan premium memberi akses sekali dan menyimpan template.
- Studio menerima 1–4 foto JPG, PNG atau WebP hingga 8 MB per foto dan menyediakan tiga contoh pakaian. Mode template menampilkan referensi terpilih. Mode manual mencocokkan kata kunci, gaya dan bahan ke katalog gratis. Foto tidak dianalisis. Arahan dicatat bersama konsep. Satu konsep memakai satu dari lima kredit demo yang dapat diisi ulang gratis. Harga dan kuota hanya data contoh.
- IndexedDB `rewear.demo.buyer` menyimpan draf, salinan foto lokal berukuran maksimal 960 px, hak akses, favorit, saldo dan riwayat. Pencatatan konsep dan debit kredit berada dalam satu transaksi. Profil menghubungkan ke peran lain dan portofolio.
- Aset WebP siap demo di `public/buyer` mencakup satu hero, sembilan foto desain, empat editorial, tiga pakaian awal, tiga detail bahan dan tiga potret mitra. Seluruhnya hasil generasi baru. Potret, rating, perkiraan harga jasa dan portofolio adalah contoh sampai mitra memberikan materi asli. Gambar sesudah adalah referensi sementara hingga integrasi AI. Logo header masih menggunakan papan identitas.

## Buyer · Phase 03B

Dari hasil Studio pilih Lihat penjahit lokal, pilih mitra, lalu pesan. Di Checkout pilih penyerahan dan periksa biaya. Setelah bayar simulasi, buka Lacak pesanan. Jalankan tindakan mitra berlabel simulasi hingga pengecekan pola. Coba revisi, kirim pola baru, lalu setujui dan lanjutkan sampai penerimaan. Beri ulasan dan cek Eco-Points melalui Profil. Pengaduan hanya dicatat di perangkat ini.

Tambahan 18 WebP lokal siap demo mencakup empat atelier, satu potret, enam pakaian awal, katun, pemeriksaan, jahitan, kemasan dan tiga ilustrasi. Seluruh 41 gambar Buyer merupakan visual generatif untuk demo. Portofolio dan foto proses bersifat ilustratif. Hasil akhir menggunakan kembali desain katalog pilihan dan revisi ditampilkan sebagai teks.

## Fashion Maker · Phase 04A

Masuk dan daftar menyimulasikan kurasi profil fiktif. Ganti penjahit lewat Profil mitra. Setiap dasbor hanya menampilkan pesanan mitranya. Pilihan latihan menambahkan contoh ke riwayat bersama tanpa memakai kredit Studio. Reset demo juga menghapus sesi mitra dan contoh tersebut.

Sembilan WebP di `public/partner` meliputi penjahit, atelier, proses, alat, inspeksi, sketsa, pasangan kemeja dan ilustrasi kosong. Semua siap untuk demo dan bersifat ilustratif. Tech-Pack mencetak skema SVG dari kategori desain dan estimasi ukuran. Verifikasi ukuran fisik sebelum digunakan. Escrow, pengembalian, upah dan kurasi hanyalah simulasi lokal.
