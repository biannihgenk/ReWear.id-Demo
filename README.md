# ReWear.id · Buyer & Fashion Maker

Phase 06.2 menghubungkan Administrator, Fashion Maker dan Buyer dalam satu simulasi di browser yang sama. Buyer menghubungkan desain Studio dengan pencarian mitra, checkout, persetujuan pola, pelacakan, ulasan dan Eco-Points. Semua transaksi dan tindakan penjahit dalam Buyer berupa simulasi lokal.

## Menjalankan secara lokal

Gunakan Node.js 22.18+ dan npm. Instalasi pertama membutuhkan registry npm atau cache. Aplikasi dapat berjalan tanpa API key, berkas .env, akun atau layanan eksternal.

```sh
cd "$HOME/Documents/ReWear.id Demo"
npm ci
npm run dev
```

Jika dependensi sudah terpasang, langsung gunakan npm run dev. Buka [demo lokal](http://127.0.0.1:3000/demo). Jika port terpakai, gunakan `npm run dev -- --port 3127` dan ubah port URL. Hentikan proses dengan Ctrl+C.

| Rute           | Status                                                   |
| -------------- | -------------------------------------------------------- |
| /              | Mengarahkan ke /demo                                     |
| /demo          | Pilih perspektif, periksa peran terakhir dan reset       |
| /buyer         | Studio, desain, mitra, pesanan, koleksi dan profil       |
| /partner       | Portal Fashion Maker, Tech-Pack, pemeriksaan dan progres |
| /admin         | Pusat bisnis, transaksi, kurasi, mutu dan audit          |
| /design-system | Pratinjau internal saat development, 404 pada produksi   |

Pilih peran, kembali melalui logo, lalu muat ulang. Terakhir dibuka menampilkan pilihan yang disimpan. Reset meminta konfirmasi dan menghapus pilihan peran lalu memulihkan data awal ketiga peran. Gunakan origin yang sama saat menguji persistensi.

## Pemeriksaan

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm start -- --port 3128
```

Dari terminal lain di root repo gunakan `PORT=3128 npm run smoke` untuk server produksi lokal. Untuk server development pada port bawaan gunakan `npm run smoke -- --dev`. Chrome harus terpasang untuk smoke. Playwright Core membuat profil terisolasi dan menyimpan tangkapan di .smoke/ yang diabaikan Git. Gunakan `npm run format` untuk memperbarui format kode.

Verifikasi awal memakai Node 26.10.0, npm 12.2.1 dan Chrome 159 headless. Uji unit mencakup pemulihan sesi, data rusak, kuota dan akses ditolak. Smoke mencakup lebar 320, 360, 375, 390, 393, 430, 768 dan 1280 px, ukuran kontrol, keyboard, reset, refresh dan pembatasan preview. Pengujian ini belum mencakup Safari, pembaca layar atau perangkat fisik.

## Struktur dan teknologi

Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4, Manrope lokal, Phosphor React, ESLint dan Prettier. Versi terkunci di package-lock.json.

```text
.agents/skills/rewear-ui-quality-review/   Alur QA lokal
AGENTS.md                                  Aturan kontribusi agent
docs/                                      Spesifikasi dan keputusan
public/brand/                              Papan identitas sumber
src/
  app/                                     Layout, rute dan preview
  components/layouts/                      AppFrame
  components/ui/                           Button dan TextField
  config/                                  Aturan komisi
  data/                                    Seed dan penyimpanan
  domain/                                  Tipe dan validasi sesi
  features/demo/                           Indeks, tampilan peran dan sesi
  styles/                                  Token RDS
tests/                                     node:test dan smoke Chrome
```

## Master Engineering Blueprint

| Dokumen                                                                                     | Gunakan untuk                                        |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [Ringkasan produk](docs/PRODUCT_BRIEF.md) dan [PRD](docs/PRD.md)                            | Sasaran, BMC, prioritas dan penerimaan               |
| [Arsitektur](docs/ARCHITECTURE.md) dan [model data](docs/DATA_MODEL.md)                     | Batas modul, diagram dan skema sesi                  |
| [Kontrak API usulan](docs/API_SPECIFICATION.md) dan [aturan bisnis](docs/BUSINESS_LOGIC.md) | Akses, validasi, transisi dan nominal                |
| [Panduan demo](docs/DEMO_EXPERIENCE.md)                                                     | Perilaku sekarang dan skenario mendatang             |
| [Identitas](docs/BRAND_GUIDELINES.md) dan [RDS](docs/DESIGN_SYSTEM.md)                      | Aset, token, alur Figma, skill dan verifikasi visual |
| [Roadmap](docs/DEVELOPMENT_ROADMAP.md) dan [keputusan](docs/DECISIONS.md)                   | Tahap, asumsi, batasan dan pertanyaan terbuka        |

Sebelum publikasi ganti papan PNG dengan ekspor resmi dan tinjau kembali dependensi lint yang sudah melewati masa dukungan.

## Mencoba Buyer

Pilih Buyer, buka Inspirasi, cari desain, lalu simpan atau pilih template. Template premium membutuhkan konfirmasi simulasi. Di Studio, pilih pakaian contoh atau unggah hingga empat foto. Sesuaikan gaya dan material lalu buat konsep. Buka Koleksi untuk melihat simpanan, atau ikon riwayat untuk meninjau konsep. Ganti peran dari Profil. Jalankan `npm run test:buyer` dan `npm run test:commerce` saat server lokal aktif untuk mengulang alur di Chrome terisolasi.

Foto dan konsep memakai IndexedDB lokal. Gunakan foto pakaian contoh. Reset di /demo memulihkan data awal. Rincian aset dan simulasi ada di [panduan demo](docs/DEMO_EXPERIENCE.md).

## Mencoba Fashion Maker

Pilih Buyer (Nara) atau Fashion Maker (Studio Perca) di [/demo](http://127.0.0.1:3000/demo). Buka RW-104 untuk validasi, RW-105 untuk persetujuan pola atau RW-106 untuk melanjutkan produksi. Untuk pesanan baru, pilih Studio Perca di marketplace. Gunakan tautan pada detail pesanan untuk berpindah peran. Mitra lain tetap memiliki pesanan sendiri dan memakai simulasi bantuan di Buyer.

Dengan server lokal aktif, jalankan `npm run test:partner` untuk siklus pesanan dan `npm run test:business` untuk profil, promosi, tiket, dompet, sinkronisasi tab serta reset. Gunakan Chrome dan origin yang sama.

Buka [/admin](http://127.0.0.1:3000/admin) pada tab lain untuk memantau pesanan yang sama. Jalankan `npm run test:partner` untuk siklus tiga peran dan `npm run test:admin` untuk kontrol bisnis, monetisasi, sengketa dan reset.

## Studio & chat · Phase 06

Jalankan `npm run dev` dan buka /buyer?view=studio. Konsep lokal berfungsi tanpa kunci. Untuk Analisis Gemini, gunakan GEMINI_API_KEY di lingkungan server atau .env.local yang diabaikan Git. Mulai ulang server setelah konfigurasi berubah. Unggah 1–4 foto atau pilih pakaian contoh. Mode Gemini mengirim satu kisi berisi semua foto terpilih dan preferensi ke Google. Sketsa SVG dan referensi katalog berlabel terpisah. Desain siap coba tidak memanggil Gemini atau mengurangi kredit. Lanjutkan ke Studio Perca untuk chat dua arah di detail pesanan.

`npm run test:studio` memakai mock. Argumen `-- --live-analysis` mengirim satu foto uji ke Google dan hanya boleh dijalankan dengan izin. Endpoint lokal membatasi tiga keberhasilan per proses server untuk semua tab dan browser, satu permintaan aktif dan delapan percobaan per menit. Reset demo tidak menghapus batas server. Restart atau instans baru memulai hitungan baru. Simpan mode gambar berbayar nonaktif. Sebelum pembukaan publik, terapkan pembatasan kuota proyek, autentikasi dan limit persisten lintas instans. Kode akses server hanya untuk demo terbatas.

## Pesanan & komunikasi · 06.2

Buka Pesanan → Percakapan sebagai Buyer atau Studio Perca. Coba RW-105 untuk persetujuan pola dan RW-106 untuk dokumentasi produksi. Pilih **Bagikan progres** sebelum mengirim foto atau catatan ke linimasa. Uji alur dengan `npm run test:communication` saat server lokal aktif. Pesan dan foto hanya tersedia pada browser dan origin yang sama.
