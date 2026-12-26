import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { businessRules as rules } from "@/config/business";
import { designById, rupiah } from "@/data/catalog";
import {
  balance,
  notifications,
  labels,
  validMeasurements,
} from "@/domain/commerce";
import { Art, Heading, route } from "../buyer/shared";
import { CheckCircle } from "../buyer/icons";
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
  const completed = c.orders.filter((o) => o.settlement);
  const entries = c.orders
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
export function Inbox() {
  const { c, commit } = useCommerce();
  const entries = notifications(c);
  const router = useRouter();
  async function mark(keys: string[]) {
    await commit((data) => ({
      ...data,
      read: [...new Set([...data.read, ...keys])],
    }));
  }
  return (
    <>
      <Heading>Kabar pesanan</Heading>
      {!entries.length ? (
        <div className="empty">
          <Art id="thread" />
          <p>Perubahan status pesanan akan muncul di sini.</p>
        </div>
      ) : (
        <>
          <Button
            variant="quiet"
            disabled={entries.every((e) => c.read.includes(e.key))}
            onClick={() => mark(entries.map((e) => e.key))}
          >
            Tandai semua dibaca
          </Button>
          {entries.map((e) => (
            <button
              className="message"
              key={e.key}
              onClick={async () => {
                await mark([e.key]);
                router.push(route("order", e.orderId));
              }}
            >
              <Art id={e.design} />
              <span>
                {!c.read.includes(e.key) && (
                  <small className="unread">Baru · </small>
                )}
                <strong>{labels[e.status]}</strong>
                <br />
                {designById(e.design)?.title} · {dateLabel(e.at)}
              </span>
            </button>
          ))}
        </>
      )}
    </>
  );
}
const faq = [
  [
    "Bagaimana Studio AI bekerja?",
    "Studio memilih referensi visual dari katalog demo. Satu konsep memakai satu kredit. Buka Kredit AI untuk mengisi ulang.",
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
  const { c, commit } = useCommerce();
  const [orderId, setOrderId] = useState(id);
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState("");
  async function send() {
    if (!message.trim()) return;
    const ticket = {
      id: crypto.randomUUID(),
      orderId,
      message: message.trim(),
      at: Date.now(),
    };
    await commit((data) => ({ ...data, tickets: [ticket, ...data.tickets] }));
    setReceipt(ticket.id.slice(0, 8));
    setMessage("");
  }
  return (
    <>
      <Heading>Pertanyaan umum</Heading>
      {faq.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <Heading>Bantuan & pengaduan</Heading>
      <p className="micro">
        Tiket demo hanya tersimpan di browser ini. Hindari data pribadi.
      </p>
      <label className="field">
        Pesanan
        <select value={orderId} onChange={(e) => setOrderId(e.target.value)}>
          <option value="">Pertanyaan umum</option>
          {c.orders.map((o) => (
            <option key={o.id} value={o.id}>
              {orderNumber(o)} · {designById(o.concept.design)?.title}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Jelaskan kendalamu
        <textarea
          value={message}
          maxLength={600}
          rows={4}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <div className="stack">
        <Button onClick={send} disabled={!message.trim()}>
          Simpan tiket demo
        </Button>
      </div>
      {receipt && (
        <p className="points-strip" role="status">
          <CheckCircle />
          Tiket #{receipt} tersimpan
        </p>
      )}
      {c.tickets.map((t) => (
        <details key={t.id}>
          <summary>
            #{t.id.slice(0, 8)} · {dateLabel(t.at)}
          </summary>
          <p>
            {t.orderId ? "RW-" + t.orderId.slice(0, 8).toUpperCase() : "Umum"} ·{" "}
            {t.message}
          </p>
        </details>
      ))}
    </>
  );
}
