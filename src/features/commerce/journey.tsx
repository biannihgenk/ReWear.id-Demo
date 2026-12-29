import Link from "next/link";
import { makerById } from "@/data/catalog";
import {
  closed,
  labels,
  makerName,
  rating,
  type Order,
  type Status,
} from "@/domain/commerce";
import { business } from "@/domain/business";
import { verified } from "@/domain/platform";
import { connected } from "@/domain/chat";
import { route } from "../buyer/shared";
import { Attachment } from "./chat";
import { dateLabel, useCommerce } from "./common";
import styles from "./journey.module.css";

const milestones: Status[] = [
  "paid",
  "accepted",
  "received",
  "inspection",
  "approved",
  "cutting",
  "sewing",
  "packing",
  "ready",
  "shipping",
  "delivered",
  "completed",
];
export function Milestones({ order: o }: { order: Order }) {
  if (o.refund) return null;
  const stages = milestones.filter(
    (s) => s !== "shipping" || o.handover === "courier",
  );
  const reached = new Set(o.events.map((e) => e.status));
  return (
    <div
      className={styles.track}
      role="img"
      aria-label={
        "Tahap tercatat · " +
        stages
          .filter((s) => reached.has(s))
          .map((s) => labels[s])
          .join(", ")
      }
    >
      {stages.map((s) => (
        <i key={s} data-done={reached.has(s)} />
      ))}
    </div>
  );
}
export function Estimate({ order: o }: { order: Order }) {
  const days = makerById(o.makerId)?.days;
  return days &&
    !closed(o) &&
    !["ready", "shipping", "delivered", "cancelPending"].includes(o.status) ? (
    <small>Estimasi jahit · {days} hari</small>
  ) : null;
}
export function MakerSummary({ order: o }: { order: Order }) {
  const { c } = useCommerce();
  const maker = makerById(o.makerId);
  if (!maker) return null;
  return (
    <details>
      <summary>
        {makerName(c, o.makerId)} · ★ {rating(maker, c).value}
      </summary>
      <p>
        {connected(o) ? business(c).profile.skill : maker.skill} ·{" "}
        {verified(c, o.makerId) ? "Terverifikasi" : "Belum terverifikasi"}
      </p>
      <Link
        className="text-action"
        href={
          route("maker", maker.id) +
          "&concept=" +
          encodeURIComponent(o.conceptId)
        }
      >
        Profil & portofolio
      </Link>
      {connected(o) && (
        <Link className="text-action" href={route("chat", o.id)}>
          Chat & riwayat konsultasi
        </Link>
      )}
    </details>
  );
}

export function Timeline({ order: o }: { order: Order }) {
  const records = [
    ...o.events.map((event, i) => {
      const version = event.inspection?.specVersion ?? 0;
      const title =
        event.status === "paid"
          ? "Pesanan dibuat · Pembayaran diterima"
          : event.inspection
            ? "Pre-Cutting Check · v" +
              (version + 1) +
              " · " +
              labels[event.status]
            : event.status === "approved"
              ? "Pola disetujui · v" +
                ((o.events[i - 1]?.inspection?.specVersion ?? 0) + 1)
              : event.status === "completed"
                ? "Penerimaan dikonfirmasi · Pesanan selesai"
                : labels[event.status];
      return {
        at: event.at,
        title,
        note: event.note,
        actor: event.actor === "buyer" ? "Buyer" : "Mitra",
        photo: undefined,
      };
    }),
    ...(o.specs ?? []).map((v, i) => ({
      at: v.at,
      title: "Koreksi spesifikasi · v" + (i + 2),
      note: v.notes,
      actor: "Mitra",
      photo: undefined,
    })),
    ...(o.messages ?? []).flatMap((m) =>
      m.progress
        ? [
            {
              at: m.at,
              title: "Dokumentasi · " + labels[m.progress],
              note: m.text,
              actor: "Mitra",
              photo: m.photo,
            },
          ]
        : [],
    ),
  ];
  if (o.qcAt)
    records.push({
      at: o.qcAt,
      title: "Kontrol mutu · " + (o.qc?.length ?? 0) + " poin diperiksa",
      note: o.qc?.join(" · ") ?? "",
      actor: "Mitra",
      photo: undefined,
    });
  if (o.review)
    records.push({
      at: o.review.at,
      title: "Ulasan · " + o.review.stars + "/5",
      note: o.review.comment,
      actor: "Buyer",
      photo: undefined,
    });
  records.sort((a, b) => b.at - a.at);
  return (
    <details className={styles.history}>
      <summary>
        Perjalanan pesanan <small>{records.length} aktivitas</small>
      </summary>
      <ol>
        {records.map((entry, i) => (
          <li key={i}>
            <small>
              {dateLabel(entry.at)} · {entry.actor}
            </small>
            <strong>{entry.title}</strong>
            {entry.note && <p>{entry.note}</p>}
            {entry.photo && <Attachment photo={entry.photo} />}
          </li>
        ))}
      </ol>
    </details>
  );
}
