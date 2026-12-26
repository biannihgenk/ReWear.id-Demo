---
name: rewear-ui-quality-review
description: Periksa regresi UI ReWear.id setelah perubahan pada RDS, pilihan peran, atau penyimpanan demo lokal. Gunakan untuk review visual mobile dan alur browser lintas peran.
---

# Review antarmuka ReWear.id

Dari root proyek, baca docs/DESIGN_SYSTEM.md dan cocokkan rute yang diubah dengan tests/smoke.mjs. Gunakan Chrome pada profil uji bawaan skrip.

1. Untuk server pengembangan gunakan `npm run dev -- --port 3127` lalu `PORT=3127 npm run smoke -- --dev`. Gunakan port lokal lain jika perlu.
2. Tinjau tangkapan di .smoke/ untuk lebar 360, 390 dan 1280. Periksa logo, tepi ilustrasi, panjang teks Indonesia, ikon dan urutan fokus. Bandingkan dengan referensi terbaru. Tambahkan skenario spesifik bila perubahan belum tercakup.
3. Saat menguji rilis gunakan `npm run build`, `npm start -- --port 3128` lalu `PORT=3128 npm run smoke`. Pastikan pratinjau internal menghasilkan 404.
4. Pisahkan hasil pengukuran overflow dan target sentuh dari kesimpulan visual. Catat URL lokal, versi browser, langkah reproduksi, pemeriksaan yang dilewati, dan hasil uji ulang setelah perbaikan. Hentikan hanya server uji yang dibuat untuk review.
