# ReWear Design System · RDS

Lihat /design-system saat development. Sumber token adalah src/styles/tokens.css. Tailwind v4 memetakan @theme ke utilitas. Gunakan variabel yang sama dalam CSS Modules. globals.css hanya memuat lapisan dasar, dialog, fokus dan preferensi gerak.

## Keputusan dasar

| Kebutuhan          | Nilai atau pemakaian                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Warna              | primary, secondary, accent, canvas, surface, line, ink dan muted dari BRAND_GUIDELINES. success, warning, error dan info selalu disertai teks. Hindari teks putih pada emas atau teal terang.                                                                                                                                              |
| Tipografi          | Manrope 500 untuk isi, 700 label dan 800 judul. Caption 14, body 16, title 20, section 26, display 32–56 px. Leading 1.55 untuk isi dan 1.08 judul. Tracking judul −0.045 em.                                                                                                                                                              |
| Ritme              | Satuan 4 px, gunakan 8 untuk kelompok kecil, 12–16 antar kontrol, 20–24 untuk panel dan 32 antarbagian. Gunakan rem agar mampu mengikuti pembesaran teks.                                                                                                                                                                                  |
| Bentuk dan lapisan | Radius kontrol 14 dan panel 20 px, elevasi panel serta raised. Header 10 dan overlay 20 disediakan. Dialog native memakai top layer.                                                                                                                                                                                                       |
| Ikon               | Phosphor React per modul dist/ssr untuk Server Components dan dist/csr untuk komponen interaktif. Ukuran sekunder 18, standar 24 dan ilustratif 30 px. Regular untuk umum, fill untuk aktif, bold untuk penekanan, duotone untuk ilustrasi, light untuk dekorasi. Sembunyikan ikon redundan dari pembaca layar dan beri nama kontrol ikon. |
| Gerak              | Tekan 120 ms dan transisi 180 ms dengan ease-touch. Hormati prefers-reduced-motion. Jangan bergantung pada hover.                                                                                                                                                                                                                          |
| Tata letak         | AppFrame memakai safe area dan min-height 100dvh. Konten mobile terpusat. Breakpoint md 48rem memisahkan pengantar dan navigasi, lg 64rem tersedia untuk kebutuhan lanjutan.                                                                                                                                                               |

## Komponen

- AppFrame memuat identitas dan tautan kembali. Gunakan Link untuk tujuan URL dan Button untuk aksi. buttonStyle mendukung tampilan aksi pada tautan. Varian primary, secondary dan quiet berbagi target minimum 44 px.
- TextField membungkus input teks dalam label. Pratinjau memeriksa nilai wajib, panjang dan spasi. Gunakan validasi domain tambahan jika data akan disimpan.
- RoleIcon dan baris tautan berada di fitur demo. Ekstrak ke shared hanya ketika ada kebutuhan kedua. SessionStatus menampilkan umpan balik dan dialog reset dengan pilihan aman pertama.
- Buyer memprioritaskan eksplorasi visual, mitra mengutamakan tugas dan pendapatan, admin mengutamakan pemantauan. Navigasi final menunggu referensi.

## Dari Figma ke kode

1. Periksa instruksi terbaru, identitas yang disetujui, frame Figma, referensi mitra lalu praktik UI. Catat frame, variabel, auto layout, aset, varian dan alur interaksi. Jika akses terbatas gunakan ekspor dan tandai hal yang belum pasti.
2. Evaluasi hierarki, kontras, jarak, area sentuh, teks panjang dan keyboard. Pertahankan bagian yang efektif. Jelaskan dampak sebelum mengubah struktur utama.
3. Petakan ke token dan komponen saat ini. Catat perbedaan dan hindari duplikasi. Buat komponen semantik dengan batas klien sekecil mungkin.
4. Uji alur utama beserta keadaan kosong, memuat, validasi, berhasil, gagal dan nonaktif yang relevan. Cek lebar 360, 375, 390, 393, 430 serta desktop. Periksa fokus, Escape, dialog, gerakan terbatas, proporsi gambar, pemotongan dan scroll. Lanjutkan dengan perangkat nyata jika tersedia.
5. Bandingkan tangkapan dengan referensi, perbaiki, ulangi dan catat keputusan. Jalankan smoke sesuai README. Pengukuran otomatis tidak menggantikan evaluasi tampilan.

## Inventaris alat

Phase 01 memakai google-drive:google-docs untuk proposal dan BMC, frontend-design untuk arah visual, browser-journey-qa untuk pengujian serta skill-creator untuk skill lokal. Skill proyek di .agents/skills/rewear-ui-quality-review menyatukan pemeriksaan berulang dengan npm run smoke. Mulai sesi Codex dari root proyek untuk menemukannya. Playwright Core memakai Chrome yang sudah ada. Pemindaian axe-core dilakukan terpisah saat penyiapan.

Tersedia saat penyiapan tetapi belum diperlukan ialah figma:figma-design-to-code, figma:figma-generate-library, imagegen, fixing-accessibility, review, supabase dan deployment-procedures. Periksa ketersediaan lagi saat fitur terkait dimulai.
