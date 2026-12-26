# Arsitektur

Satu aplikasi Next.js App Router dan React melayani tiga perspektif. Monolit modular memudahkan berbagi aturan dan pengujian lokal tanpa memelihara beberapa deployment. Saat ini batas modul konkret berpusat pada sesi demo.

```mermaid
flowchart TD
 App["src/app · routes"] --> Layout["AppFrame dan RDS"]
 App --> Demo["DemoIndex / RoleShell"]
 Demo --> Seed["perspectives"]
 Demo --> Session["RememberRole / SessionStatus"]
 Session --> Repo["createDemoRepository"]
 Repo --> Model["DemoSession / isRole"]
 Repo --> Seed
 Repo --> Store[("localStorage")]
```

## Pembagian tanggung jawab

- Route statis /demo, /buyer, /partner dan /admin menyusun Server Components. / mengarahkan ke /demo. /design-system menolak akses di luar development. Preview tidak muncul di menu.
- Kode klien terbatas pada sesi, dialog dan formulir interaktif. Kode akses browser berada di src/data. Pilihan terakhir berasal dari snapshot primitif melalui useSyncExternalStore, tanpa salinan global di Context. Saat SSR dan hidrasi awal nilainya null. Efek mencatat peran saat shell dibuka. Reset memberi sinyal di tab yang sama. Peristiwa storage dan pageshow memicu pembacaan ulang.
- Repository menerima fungsi pengambil StoragePort. read mengembalikan peran, null, invalid atau unavailable. save mengembalikan boolean. Kontrak sinkron ini sesuai untuk nilai kecil. Objek JSON divalidasi saat dibaca. Kebijakan migrasi dibahas di DATA_MODEL.
- src/domain berisi tipe dan validasi. src/config menjadi tempat aturan lintas fitur. Tambahkan layanan aplikasi saat ada alur bisnis nyata. Jangan menghitung komisi di presentasi.

## Evolusi

```mermaid
sequenceDiagram
 participant User as Pengunjung
 participant View as Halaman peran
 participant Data as Repository
 participant Demo as Halaman demo
 User->>View: Buka rute peran
 View->>Data: save(role)
 Data-->>View: berhasil atau tampilkan peringatan
 User->>Demo: Kembali
 Demo->>Data: read()
 Data-->>Demo: snapshot tervalidasi
```

Development dan build lokal tidak membutuhkan variabel lingkungan. npm ci membutuhkan akses registry atau cache. Aset dan font disajikan lokal. Tidak ada layanan jaringan bisnis. Origin termasuk port sehingga server dev dan produksi berbeda port mempunyai data masing-masing.

`commerceTransaction` di data/buyer-repository.ts memakai transaksi IndexedDB yang sama dengan Buyer. Partner dan Admin dapat mengakses data yang sama melalui fungsi ini. Jalankan `transition` dengan aktor dan panjang riwayat yang diharapkan di dalam transaksi. AI, pembayaran dan logistik akan berada di balik layanan server. Produksi harus memverifikasi identitas, kewenangan atas setiap objek, input, transisi dan nominal di server. Pisahkan penyimpanan demo dan produksi. Hindari mengekspos data sensitif lewat log, aset statis, bundel klien atau variabel publik.
