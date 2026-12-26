<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# ReWear.id · pedoman proyek

Tujuan pertama ialah demo yang dapat dikembangkan menjadi layanan circular fashion. Satu codebase menghubungkan pemilik pakaian, penjahit lokal, dan pengelola. Tinjau README, docs/PRD.md, docs/DESIGN_SYSTEM.md, docs/DECISIONS.md serta dokumen fitur sebelum mengubah kode. Ikuti arahan terbaru pemilik produk. Jaga cakupan fase yang diminta dan periksa perubahan lokal sebelum menulis.

## Mengembangkan fitur

1. Tentukan aktor, kondisi awal, hasil terlihat, keadaan gagal dan kriteria penerimaan. Cocokkan dengan roadmap. Pastikan lebih dahulu keputusan yang mengubah biaya, keamanan, atau model usaha.
2. Periksa token dan komponen RDS. Pelajari referensi terbaru sesuai alur Figma di DESIGN_SYSTEM. Pertahankan pola yang sudah baik, catat perbaikan aksesibilitas dan alasan setiap perubahan besar.
3. Gunakan npm, TypeScript strict, nama kode Inggris, dan teks antarmuka Indonesia. Route menyusun komponen. Tempatkan interaksi dalam fitur, aturan murni di domain, konstanta bisnis di config, dan I/O di data. Pilih Server Component kecuali perlu interaksi atau API browser. Hindari any, dependensi siklik dan abstraksi spekulatif.
4. Tulis pengujian batas aturan. Tangani kondisi kosong, menunggu, gagal, sukses, validasi, kontrol nonaktif dan konfirmasi sesuai konteks. Pakai satu sumber data lintas peran. Versikan dan validasi data tersimpan. Batasi reset pada namespace demo.
5. Hindari PII, kunci layanan, unggahan asli dan penyimpanan gambar base64 dalam demo. Tandai simulasi. Peran lokal hanya untuk navigasi. Integrasi luar, autentikasi produksi dan deployment menunggu lingkup yang sesuai.

## Kriteria selesai

Jalankan format:check, lint, typecheck, test, build serta smoke sesuai README. Tinjau visual mobile, desktop, keyboard, kontras dan reduced motion untuk perubahan UI. Skill proyek rewear-ui-quality-review menjelaskan alur uji. Perbaiki temuan dan uji ulang. Perbarui README, keputusan dan spesifikasi terkait bila perilaku berubah. Catat yang benar-benar diuji, batasan dan pekerjaan tersisa. Jangan mencampur perubahan milik pengguna dalam tugas ini.
