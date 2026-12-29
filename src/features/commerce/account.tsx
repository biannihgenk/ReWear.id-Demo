import { Tickets } from "../business/tickets";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { businessRules as rules } from "@/config/business";
import { rupiah } from "@/data/catalog";
import { balance, buyerOrders, validMeasurements } from "@/domain/commerce";
import { Art, Heading, route } from "../buyer/shared";

import { orderNumber, dateLabel, useCommerce } from "./common";

export function Settings() {
  const { c, commit, notify } = useCommerce();
  const router = useRouter();
  const checkout = useSearchParams().get("checkout");
  const [error, setError] = useState("");
  async function save(form: FormData) {
    const name = String(form.get("name")).trim();
    const values = ["chest", "waist", "sleeve"].map((key) => form.get(key));
    const measurements = values.some(Boolean)
      ? {
          chest: Number(values[0]),
          waist: Number(values[1]),
          sleeve: Number(values[2]),
        }
      : null;
    if (!name || name.length > 30) {
      setError("Isi nama panggilan demo.");
      return;
    }
    if (measurements && !validMeasurements(measurements)) {
      setError(
        "Lengkapi tiga ukuran dalam rentang yang tertera atau kosongkan semua.",
      );
      return;
    }
    await commit((data) => ({ ...data, name, measurements }));
    notify("Profil tersimpan");
    router.push(checkout ? route("checkout", checkout) : route("profile"));
  }
  return (
    <form
      className="preferences"
      onSubmit={(e) => {
        e.preventDefault();
        void save(new FormData(e.currentTarget));
      }}
    >
      <p className="hint">Gunakan data contoh untuk profil demo lokal ini.</p>
      <label className="field">
        Nama panggilan
        <input name="name" required maxLength={30} defaultValue={c.name} />
      </label>
      <Heading>Ukuran tubuh</Heading>
      <p className="micro">
        Opsional · Dalam sentimeter untuk pesanan berikutnya.
      </p>
      {(
        [
          ["chest", "Lingkar dada", 40, 200],
          ["waist", "Lingkar pinggang", 35, 200],
          ["sleeve", "Panjang lengan", 15, 100],
        ] as const
      ).map(([name, label, min, max]) => (
        <label key={name} className="field">
          {label} (cm)
          <input
            type="number"
            step="0.1"
            min={min}
            max={max}
            placeholder={min + "–" + max}
            name={name}
            defaultValue={c.measurements?.[name]}
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className="stack">
        <Button type="submit">Simpan profil</Button>
      </div>
    </form>
  );
}
export function Rewards() {
  const { c } = useCommerce();
  const completed = buyerOrders(c).filter((o) => o.settlement);
  const entries = buyerOrders(c)
    .flatMap((o) => [
      ...(o.settlement
        ? [{ at: o.settlement.at, points: o.settlement.points, order: o }]
        : []),
      ...(o.refund?.points
        ? [{ at: o.refund.at, points: o.refund.points, order: o }]
        : []),
      ...(o.quote.pointsUsed
        ? [{ at: o.payment.at, points: -o.quote.pointsUsed, order: o }]
        : []),
    ])
    .sort((a, b) => b.at - a.at);
  return (
    <>
      <div className="reward-card">
        <div>
          <h2>{balance(c)} poin</h2>
          <p>{completed.length} proyek upcycling selesai</p>
        </div>
        <Art id="rewards" />
      </div>
      <p className="hint">
        Setiap pesanan selesai memberi {rules.completionPoints} poin. Tukarkan{" "}
        {rules.redemptionPoints} poin saat checkout untuk potongan{" "}
        {rupiah(rules.redemptionValue)} pada pesanan demo berikutnya.
      </p>
      <Heading>Riwayat poin</Heading>
      <div className="list">
        {entries.map((entry) => (
          <Link
            key={entry.order.id + ":" + entry.points}
            href={route("order", entry.order.id)}
          >
            <div>
              {orderNumber(entry.order)}
              <p className="micro">{dateLabel(entry.at)}</p>
            </div>
            <span>
              {entry.points > 0 ? "+" : ""}
              {entry.points} poin
            </span>
          </Link>
        ))}
      </div>
      {!entries.length && (
        <p>Riwayat akan muncul setelah pesanan pertama selesai.</p>
      )}
      <Link className="text-action" href={route("orders")}>
        Lihat pesanan
      </Link>
    </>
  );
}
const faq = [
  [
    "Bagaimana Studio AI bekerja?",
    "Konsep lokal memakai referensi katalog. Analisis Gemini mengirim semua foto terpilih dan arahan ke Google untuk rekomendasi teks. Satu konsep berhasil memakai satu kredit, kecuali paket Ultra.",
  ],
  [
    "Kapan pakaian dipotong?",
    "Setelah penjahit memeriksa bahan dan kamu menyetujui pola terbaru. Gunakan Minta revisi untuk mengubah pola sebelum menyetujui.",
  ],
  [
    "Bagaimana pembayaran dilakukan?",
    "Pembayaran, kurir, dan pencatatan komisi disimulasikan di perangkat ini. Tidak ada biaya nyata.",
  ],
  [
    "Bagaimana menghapus data?",
    "Buka halaman pilihan peran lalu tekan Reset. Foto, profil, pesanan dan riwayat demo di browser ini akan dihapus.",
  ],
];
export function Help({ id }: { id: string }) {
  return (
    <>
      <Tickets id={id} />
      <Heading>Pertanyaan umum</Heading>
      {faq.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}
