# Aturan bisnis

## Komisi dan harga

Sumber nilai komisi adalah `businessRules.sewingCommissionPercent` di src/config/business.ts. Simulasi lokal mencatat komisi saat pesanan selesai. Pencairan hanya simulasi.

- Nilai rupiah berupa integer aman dan tidak negatif. Tampilkan memakai Intl.NumberFormat untuk id-ID. Tolak harga yang tidak valid dan validasi jumlah akhir.
- Total usulan adalah jasa jahit ditambah bahan tambahan dan pengiriman. Tampilkan rincian sebelum konfirmasi. Revisi harga memerlukan persetujuan baru dan riwayat penawaran.
- Terapkan 10% hanya pada jasa jahit pesanan selesai. Jasa Rp250.000 dengan bahan Rp40.000 dan ongkir Rp15.000 menghasilkan total Rp305.000, komisi Rp25.000 dan hak jasa mitra Rp225.000 sebelum biaya lain. Bahan dan ongkir tidak masuk dasar komisi.
- Usulan pembulatan ialah rupiah terdekat satu kali pada komisi, lalu hak jasa dihitung sebagai selisih agar selalu seimbang. Putuskan kasus pecahan, diskon dan pengembalian dana sebelum transaksi. Simpan tarif per versi penawaran. Penyelesaian berulang tidak boleh menggandakan pencatatan.

## Alur demo aktif

Satu draf menjadi satu pesanan saat dibayar. Mitra memvalidasi desain dan mengirim pola. Revisi membutuhkan pengajuan ulang. Hanya Buyer boleh menyetujui versi terbaru. Urutan berikutnya adalah potong, jahit, siap, pengiriman jika memakai kurir, serah terima dan konfirmasi Buyer. Penyelesaian mencatat komisi atas jasa, hak jasa mitra dan 50 poin sekali. Penukaran 50 poin mengurangi total Rp5.000 tanpa mengubah dasar komisi. Nominal, poin, kuota dan tarif demo diatur melalui `businessRules`.

## Operasi mitra 04B

Komisi dan upah memakai harga jasa yang tersimpan. Estimasi ditahan setelah penerimaan, lalu menjadi upah saat Buyer mengonfirmasi selesai. Penolakan beralasan mengembalikan dana demo dan poin. Pembatalan setelah kain diterima memerlukan persetujuan Buyer. Keduanya tanpa komisi.

Penerimaan kain mendahului tiga pemeriksaan fisik. Penyesuaian dan revisi memerlukan persetujuan pola terbaru. Pemotongan, jahit, pengemasan, kesiapan, pengiriman opsional dan serah terima berjalan berurutan. Aksi mitra memeriksa profil aktif, pemilik dan versi pesanan. Studio Perca hanya memproses pesanan miliknya. Mitra lain tidak dapat dipilih sebagai akun.

Saldo tersedia adalah jumlah upah yang sudah cair dikurangi penarikan dan pembelian promosi. Debit harus positif, unik, sesuai versi buku transaksi dan tidak melebihi saldo. Asumsi demo di `businessRules` menetapkan promosi Rp25.000 per tujuh hari, diperpanjang dari akhir periode aktif. Saat penerimaan dijeda, penempatan unggulan disembunyikan dan pesanan aktif tetap bisa dikerjakan. Tiket garansi dapat diajukan dalam 48 jam setelah selesai. Mitra merespons, menangani dan mengajukan penyelesaian untuk dikonfirmasi Buyer.

## Siklus pesanan usulan untuk produksi

| Asal        | Aksi dan syarat                                                 | Tujuan                                    |
| ----------- | --------------------------------------------------------------- | ----------------------------------------- |
| draft       | Buyer menyetujui penawaran aktif                                | requested                                 |
| requested   | Mitra terkait menyetujui spesifikasi atau menolak dengan alasan | accepted atau rejected                    |
| requested   | Buyer membatalkan sebelum diterima                              | cancelled                                 |
| accepted    | Mitra menerima pakaian dan mencatat hasil inspeksi kain         | inspected atau issue                      |
| inspected   | Syarat pengerjaan terpenuhi dan kain layak dipotong             | in_progress                               |
| in_progress | Mitra menyelesaikan jahitan dan kontrol mutu                    | ready                                     |
| ready       | Penyerahan tercatat                                             | delivered                                 |
| delivered   | Buyer mengonfirmasi penerimaan atau mengajukan masalah          | completed atau issue                      |
| issue       | Tindak lanjut terverifikasi sesuai kebijakan yang disetujui     | revisi atau pembatalan menunggu keputusan |

Semua transisi lain ditolak secara default. Status completed, rejected dan cancelled bersifat akhir. Status pembayaran dipisahkan dari pengerjaan. Catat aktor, waktu, versi, alasan dan status setiap perubahan. Komisi nol sebelum completed. Garansi 2×24 jam serta escrow di proposal masih perlu rincian layanan, bukti dan penanganan sengketa.

## Aturan usulan lainnya

- Paket freemium memberikan hak berdasarkan periode. Cadangkan kredit per permintaan, catat debit sekali saat sukses dan lepaskan saat gagal. Jangan biarkan saldo negatif. Kuota harian, akses tanpa batas di BMC, top-up dan harga belum disepakati.
- Promosi hanya berlaku pada mitra layak dalam jendela aktif. Tampilkan label Sponsor. Jangan mengesampingkan kecocokan bahan atau kapasitas.
- Pembelian templat membuka hak penggunaan sesuai versi dan lisensi. Menyimpan inspirasi tidak membuka templat. Cegah pembelian ganda atas hak yang sama.
- Berikan poin hanya sekali pada pesanan memenuhi syarat. Pembalikan harus tercatat. Metode dampak, nilai dan kedaluwarsa poin masih terbuka. Hindari klaim penghematan tanpa metode terverifikasi.

Tes tahap konektivitas harus mencakup jasa nol, batas nominal, satu rupiah, penyelesaian berulang, event di luar urutan, aktor salah, kegagalan AI dan promosi kedaluwarsa.

## Phase 05 · Keuangan

GMV menjumlahkan pembayaran pesanan pada periode terpilih (WIB). Pengembalian dicatat terpisah. Escrow platform mencakup pembayaran aktif, sementara escrow mitra hanya memuat hak bersih pekerjaan yang sudah diterima. Komisi 10% dihitung sekali dari jasa jahit saat selesai. Pendapatan lainnya berasal dari aktivasi paket AI, penjualan template dan promosi berbayar. Jeda atau publikasi ulang tidak membentuk transaksi baru. CSV mengikuti filter buku transaksi.
