import { businessRules } from "@/config/business";
import { Scene } from "./shared";
export function Guide() {
  return (
    <div className="p-guide">
      <Scene name="tools" />
      <details open>
        <summary>Panduan kerja & standar mutu</summary>
        <ol>
          <li>
            Cocokkan desain dan catatan dengan kemampuan atelier sebelum
            menerima.
          </li>
          <li>
            Gunakan ukuran pelanggan dalam cm. Konfirmasi angka contoh sebelum
            memotong. Toleransi demo ±{businessRules.measurementToleranceCm} cm.
          </li>
          <li>
            Periksa kain fisik dan ajukan pola atau penguatan. Tunggu
            persetujuan terbaru sebelum memotong.
          </li>
          <li>
            Periksa jahitan, kemas dengan kertas kraft, lalu catat penyerahan.
            Upah tercatat saat Buyer mengonfirmasi penerimaan.
          </li>
        </ol>
      </details>
      <details>
        <summary>Bagaimana escrow bekerja?</summary>
        <p>
          Upah dari jasa ditahan sampai pelanggan mengonfirmasi penerimaan.
          Rekap dan simulasi tarik saldo ada di Dompet.
        </p>
      </details>
      <details>
        <summary>Ada keluhan pelanggan?</summary>
        <p>
          Buka Garansi & keluhan di Profil. Periksa bukti dan tanggapi sebelum
          menandai perbaikan selesai. Garansi demo berlaku 2×24 jam.
        </p>
      </details>
      <details>
        <summary>Bagaimana mengganti peran?</summary>
        <p>
          Pilih Buka Buyer dari Profil. Gunakan browser yang sama untuk
          melanjutkan pesanan dan persetujuan pola.
        </p>
      </details>
    </div>
  );
}
