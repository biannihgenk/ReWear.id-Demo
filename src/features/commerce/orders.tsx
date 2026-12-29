import { Milestones, Estimate, Timeline, MakerSummary } from "./journey";
import styles from "./journey.module.css";
import { Attachment } from "./chat";
import { Pattern } from "../partner/tech";
import { Chat } from "../commerce/chat";
import { conceptInfo } from "@/domain/platform";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { rupiah } from "@/data/catalog";
import {
  buyerOrders,
  primaryMaker,
  makerName,
  actorFor,
  labels,
  nextStatuses,
  reviewOrder,
  transition,
  type Order,
  type Status,
} from "@/domain/commerce";
import { Art, Empty, route, Save } from "../buyer/shared";
import { Star, CaretRight } from "../buyer/icons";
import {
  Breakdown,
  Confirm,
  dateLabel,
  GarmentPair,
  orderNumber,
  Specifications,
  useCommerce,
} from "./common";

const steps: Partial<Record<Status, string>> = {
  accepted: "Validasi kelayakan desain",
  received: "Konfirmasi kain diterima",
  packing: "Mulai mengemas",
  inspection: "Periksa kain dan kirim pola",
  cutting: "Mulai pemotongan",
  sewing: "Mulai menjahit",
  ready: "Selesaikan jahitan",
  shipping: "Kirim dengan kurir",
  delivered: "Serahkan pakaian",
};
const instructions: Record<Status, string> = {
  rejected:
    "Mitra menolak pesanan. Dana dan poin yang dipakai dikembalikan dalam simulasi.",
  cancelled: "Dana dan poin yang dipakai sudah dikembalikan dalam simulasi.",
  cancelPending:
    "Mitra mengusulkan pembatalan sebelum pemotongan. Setujui untuk mengembalikan dana dan poin, atau minta revisi.",
  received: "Mitra memeriksa serat, sambungan, dan kecukupan bahan.",
  packing: "Mitra sedang mengemas pakaianmu.",
  paid: "Penjahit meninjau spesifikasi, ukuran, dan desain pilihanmu.",
  accepted:
    "Desain dapat dikerjakan. Serahkan pakaian untuk pemeriksaan kondisi kain.",
  inspection: "Kain hanya dipotong setelah kamu menyetujui pola.",
  revision:
    "Penjahit akan meninjau catatan revisi dan mengirimkan pola untuk persetujuan baru.",
  approved: "Penjahit dapat mulai memotong sesuai pola yang kamu setujui.",
  cutting: "Bahan sedang dipotong sesuai pola yang disetujui.",
  sewing: "Penjahit sedang menyatukan potongan dan merapikan jahitan.",
  ready: "Jahitan selesai dan pakaian sudah dikemas.",
  shipping: "Pakaian sedang diantar kurir lokal.",
  delivered: "Periksa hasil jahitan dan pastikan pakaian sudah kamu terima.",
  completed: "Terima kasih sudah memberi pakaianmu kesempatan kedua.",
};
function Actions({ order }: { order: Order }) {
  const { c, changeOrder, notify } = useCommerce();
  const [revise, setRevise] = useState(false);
  const [note, setNote] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const next = nextStatuses(order)[0];
  if (!next) return null;
  async function advance(target: Status) {
    if (target === "revision" && !note.trim()) {
      setInvalid(true);
      return;
    }
    setBusy(true);
    const data = await changeOrder(order.id, (o) =>
      transition(
        o,
        order.events.length,
        target,
        actorFor(target),
        Date.now(),
        target === "revision" ? note : "",
        target === "inspection"
          ? { fibres: true, seams: true, dimensions: true, decision: "safe" }
          : undefined,
      ),
    );
    const current = data.orders.find((o) => o.id === order.id);
    setBusy(false);
    if (current?.status !== target)
      notify("Status sudah berubah. Cek kembali pesanan.");
    window.scrollTo(0, 0);
  }
  if (next === "approved" || next === "cancelled")
    return (
      <section className="approval">
        {next === "cancelled" ? (
          <h3>Alasan pembatalan</h3>
        ) : (
          <h3>
            {conceptInfo(order.concept)?.title} · Pola{" "}
            {order.events.filter((e) => e.status === "inspection").length}
          </h3>
        )}
        <p>{order.events.at(-1)?.note}</p>
        {order.specs?.at(-1) && (
          <p>
            Spesifikasi v{order.specs.length + 1} · {order.specs.at(-1)?.width}{" "}
            × {order.specs.at(-1)?.length} cm · {order.specs.at(-1)?.notes}
          </p>
        )}
        <p className="micro">
          Bahan {order.concept.material} · Harga tetap{" "}
          {rupiah(order.quote.total)}
        </p>
        {(order.concept.changes.length > 0 ||
          order.concept.note ||
          order.note) && (
          <details>
            <summary>Detail jahitan & catatanmu</summary>
            <p>
              {[...order.concept.changes, order.concept.note, order.note]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </details>
        )}
        {revise ? (
          <>
            <label className="field">
              Apa yang perlu diubah?
              <textarea
                aria-invalid={invalid}
                required
                rows={3}
                value={note}
                maxLength={400}
                onChange={(e) => {
                  setNote(e.target.value);
                  setInvalid(false);
                }}
              />
            </label>
            {invalid && (
              <p role="alert">Tuliskan perubahan yang kamu inginkan.</p>
            )}
            <Button disabled={busy} onClick={() => advance("revision")}>
              Kirim revisi
            </Button>
            <Button variant="secondary" onClick={() => setRevise(false)}>
              Batal
            </Button>
          </>
        ) : (
          <div className="approval-actions">
            {next === "cancelled" ? (
              <Confirm
                title="Batalkan pesanan?"
                label="Setujui batal"
                confirm="Batalkan pesanan"
                onConfirm={() => advance("cancelled")}
                disabled={busy}
              >
                <p>
                  Pengembalian dana simulasi sebesar{" "}
                  {rupiah(order.payment.amount)}. Tidak ada komisi atau upah
                  yang dicairkan.
                </p>
              </Confirm>
            ) : (
              <Confirm
                title="Setujui pola ini?"
                label="Setujui pola"
                confirm="Setujui pemotongan"
                disabled={busy}
                onConfirm={() => advance("approved")}
              >
                <p>
                  Penjahit dapat memotong kain mengikuti pola ini. Perubahan
                  pola ditutup setelah persetujuan.
                </p>
              </Confirm>
            )}
            <Button variant="secondary" onClick={() => setRevise(true)}>
              Minta revisi
            </Button>
          </div>
        )}
      </section>
    );
  if (next === "completed")
    return (
      <div className="stack">
        <Confirm
          title="Sudah menerima pakaian?"
          label="Konfirmasi penerimaan"
          confirm="Selesaikan pesanan"
          disabled={busy}
          onConfirm={() => advance(next)}
        >
          <p>
            Pastikan hasil jahitan sudah sesuai. Konfirmasi ini menyelesaikan
            pesanan dan mencatat poin demo.
          </p>
        </Confirm>
      </div>
    );
  if (order.makerId === primaryMaker)
    return (
      <Link className="text-action" href={"/partner?view=order&id=" + order.id}>
        Lanjut di {makerName(c, order.makerId)}
      </Link>
    );
  return (
    <div className="partner-action">
      <small>Simulasi bantuan · Mitra pendukung</small>
      <Button disabled={busy} onClick={() => advance(next)}>
        {steps[next]}
      </Button>
    </div>
  );
}
function Completion({ order }: { order: Order }) {
  const { changeOrder, notify } = useCommerce();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState(false);
  async function submit() {
    if (!stars) {
      setError(true);
      return;
    }
    await changeOrder(order.id, (o) =>
      reviewOrder(o, { stars, comment, at: Date.now() }),
    );
    notify("Ulasan tersimpan");
  }
  return (
    <>
      <Link className="points-strip" href={route("rewards")}>
        <Art id="rewards" />
        <span>
          <strong>+{order.settlement?.points} Eco-Points</strong>
          <br />
          Satu proyek upcycling selesai
        </span>
        <CaretRight aria-hidden />
      </Link>
      {order.review ? (
        <div className="testimonial">
          <strong>Ulasanmu · {order.review.stars}/5</strong>
          <p>{order.review.comment}</p>
          {order.review.reply && (
            <blockquote>Balasan mitra · {order.review.reply}</blockquote>
          )}
        </div>
      ) : (
        <section className="stack">
          <h3>Bagaimana hasil jahitannya?</h3>
          <div className="stars" role="group" aria-label="Nilai penjahit">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                aria-pressed={n === stars}
                aria-label={n + " bintang"}
                onClick={() => {
                  setStars(n);
                  setError(false);
                }}
              >
                <Star size={32} weight={n <= stars ? "fill" : "regular"} />
              </button>
            ))}
          </div>
          {error && <p role="alert">Pilih jumlah bintang terlebih dahulu.</p>}
          <textarea
            maxLength={400}
            rows={3}
            aria-label="Ulasan penjahit"
            placeholder="Ceritakan pengalamanmu (opsional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <Button onClick={submit}>Simpan ulasan</Button>
        </section>
      )}
      <div className="stack">
        <Link className="action" href={route("studio")}>
          Berkreasi lagi
        </Link>
        <Link className="text-action" href={route("orders")}>
          Lihat pesanan lain
        </Link>
      </div>
    </>
  );
}
export function Tracking({ id }: { id: string }) {
  const { c } = useCommerce();
  const o = buyerOrders(c).find((item) => item.id === id);
  if (!o)
    return (
      <Empty href={route("orders")} label="Riwayat pesanan">
        Pesanan tidak ditemukan.
      </Empty>
    );
  const done = o.status === "completed";
  const latest = o.events.at(-1)!;
  const doc = o.messages?.findLast((m) => m.progress);
  const version = (o.specs?.length ?? 0) + 1;
  return (
    <>
      <div className="section-head">
        <div>
          <small className="micro">
            {orderNumber(o)} · {makerName(c, o.makerId)}
          </small>
          <h2 aria-live="polite">{labels[o.status]}</h2>
        </div>
        <Save id={o.concept.id} title={conceptInfo(o.concept).title} />
      </div>
      <div className={styles.activity}>
        <strong>
          {conceptInfo(o.concept).title} · Desain v{o.concept.edition ?? 1}
        </strong>
        <small>
          {dateLabel(latest.at)} · Spesifikasi v{version}
        </small>
        <Milestones order={o} />
        <p>{instructions[o.status]}</p>
        <Estimate order={o} />
      </div>
      {doc && (
        <div className={styles.activity}>
          <small>
            Dokumentasi · {labels[doc.progress!]} · {dateLabel(doc.at)}
          </small>
          <p>{doc.text}</p>
          {doc.photo && <Attachment photo={doc.photo} />}
        </div>
      )}
      <Chat order={o} />
      {o.refund && (
        <blockquote>
          {o.events.at(-1)?.note} · Pengembalian {rupiah(o.refund.amount)}
        </blockquote>
      )}
      {o.status === "revision" && (
        <blockquote>{o.events.at(-1)?.note}</blockquote>
      )}
      {done ? (
        <Completion order={o} />
      ) : (
        <Actions key={o.events.length} order={o} />
      )}
      <Timeline order={o} />
      <details>
        <summary>Desain & spesifikasi</summary>
        <GarmentPair concept={o.concept} final={done} />
        <Specifications
          concept={o.concept}
          measurements={o.measurements}
          paired
        />
        {o.note && <p>Catatan · {o.note}</p>}
      </details>
      <details className="rw-fold">
        <summary>
          Tech-Pack · v{version}
          {o.events.some((e) => e.status === "approved") ? " · Disetujui" : ""}
        </summary>
        <Pattern order={o} />
      </details>
      <details>
        <summary>Transaksi · {rupiah(o.payment.amount)}</summary>
        <p>
          {o.handover === "direct" ? "Antar dan ambil sendiri" : "Kurir lokal"}{" "}
          · Simulasi
        </p>
        <Breakdown price={o.quote} />
        <p>
          {o.payment.id} · Lunas · {dateLabel(o.payment.at)}
        </p>
        <p>
          {o.refund
            ? "Dana dikembalikan · " +
              rupiah(o.refund.amount) +
              " · " +
              dateLabel(o.refund.at)
            : o.settlement
              ? "Escrow dicairkan · " + dateLabel(o.settlement.at)
              : o.status === "paid"
                ? "Menunggu validasi mitra"
                : "Escrow tertahan hingga konfirmasi penerimaan"}
        </p>
      </details>
      <MakerSummary order={o} />
      <Link className="text-action" href={route("help", o.id)}>
        Bantuan pesanan ini
      </Link>
    </>
  );
}
