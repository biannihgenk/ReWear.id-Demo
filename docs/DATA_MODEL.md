# Model data

## Tersimpan sekarang

Kunci `rewear.demo.session` menyimpan `{"version":1,"activeRole":"partner"}`. Nilai valid adalah buyer, partner, admin atau null. Tanpa kunci, gunakan seed null. JSON rusak, skema lain dan peran tak dikenal ditandai invalid. Pengunjung dapat menimpa dengan membuka peran valid atau menghapusnya lewat reset. Akses ditolak menghasilkan unavailable. Tidak ada cookie, data identitas atau gambar di sesi ini. Skema baru perlu migrasi eksplisit atau pemulihan aman dengan pemberitahuan.

## ERD konseptual untuk tahap berikutnya

Entitas di bawah ini merupakan rancangan. DemoSession lokal hanya menunjuk nama peran saat ini. Pesanan demo Phase 03B disimpan pada `Buyer.commerce` di IndexedDB. Setiap `Order` memuat salinan konsep dan ukuran, ID mitra, harga, pembayaran simulasi, peristiwa berurutan, serta penyelesaian dan ulasan bila ada. Belum ada akun produksi.

```mermaid
erDiagram
 User ||--o{ UserRole : has
 User ||--o| BuyerProfile : owns
 User ||--o| FashionMakerProfile : operates
 BuyerProfile ||--o{ Garment : owns
 Garment ||--o{ DesignGarment : used_in
 Design ||--|{ DesignGarment : references
 DesignTemplate o|--o{ Design : inspires
 BuyerProfile ||--o{ SavedDesign : saves
 Design ||--o{ SavedDesign : bookmarked
 BuyerProfile ||--o{ Design : creates
 FashionMakerProfile ||--o{ Service : offers
 Service ||--o{ Order : priced_for
 Design ||--o{ Order : describes
 BuyerProfile ||--o{ Order : requests
 FashionMakerProfile ||--o{ Order : receives
 Order ||--|{ OrderEvent : records
 Order ||--o{ Payment : attempts
 Order ||--o{ FinancialTransaction : settles
 Order ||--o| Review : rated
 Order ||--o{ EcoReward : grants
 User ||--o{ Subscription : subscribes
 User ||--o{ CreditTransaction : consumes
 User ||--o{ Notification : receives
 FashionMakerProfile ||--o{ Promotion : sponsors
 DemoSession o|--o{ Order : scopes
```

| Entitas                           | Kolom kunci dan batasan usulan                                                                                                                                       |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User, UserRole                    | ID stabil, status active atau suspended. Pasangan userId dan role unik. Admin perlu hak eksplisit.                                                                   |
| BuyerProfile, FashionMakerProfile | userId unik per jenis profil. Status mitra pending, verified atau rejected. Pisahkan ketersediaan dari verifikasi.                                                   |
| Garment, Design, DesignGarment    | Pemilik, referensi berkas, bahan dan kondisi. Desain draft atau ready memiliki revisi. Satu pasangan designId dan garmentId hanya sekali dan pemilik harus sesuai.   |
| DesignTemplate, SavedDesign       | Lisensi, versi, status publikasi dan harga jika berbayar. Simpanan unik per buyerId dan designId. Hak pakai berbayar perlu bukti pembelian tersendiri.               |
| Service, Order                    | Service mengacu ke mitra. Pesanan mengunci pemilik, mitra, layanan, revisi desain, nominal rupiah, tarif komisi, status dan versi. Mitra harus cocok dengan layanan. |
| OrderEvent                        | orderId dan nomor urut unik, waktu UTC, aktor, asal, tujuan dan alasan. Hanya tambah.                                                                                |
| Payment, FinancialTransaction     | Referensi eksternal unik per penyedia, status pending, paid, failed atau refunded. Buku transaksi mencatat jenis, nominal dan kunci idempotensi unik.                |
| Subscription, CreditTransaction   | Awal dan akhir periode, paket, status. Mutasi kredit bertanda, alasan dan referensi unik per operasi.                                                                |
| Promotion, Review                 | Slot, mitra dan rentang waktu valid. Satu ulasan oleh pemesan per pesanan selesai.                                                                                   |
| Notification, EcoReward           | Penerima dan waktu baca. Mutasi poin unik per order dan aturan, dengan referensi pembalikan.                                                                         |
| DemoSession                       | ID sesi dan versi seed kelak mengisolasi data latihan. Jangan kirim pesanan demo ke penyedia eksternal.                                                              |

Gunakan identifier opak, waktu UTC, validasi relasi pada penulisan dan bilangan bulat rupiah. File sementara memakai object URL yang dibebaskan saat selesai atau IndexedDB bila perlu bertahan lokal.
