import { Chat } from "../commerce/chat";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/controls";
import { rupiah } from "@/data/catalog";
import {
  actorFor,
  earnings,
  labels,
  nextStatuses,
  type Inspection,
  type Order,
  type Status,
} from "@/domain/commerce";
import { Heading, route } from "../buyer/shared";
import { Check, CaretRight } from "../buyer/icons";
import {
  Breakdown,
  Confirm,
  dateLabel,
  GarmentPair,
  orderNumber,
  Specifications,
} from "../commerce/common";
import { Badge, Scene, path, titleOf, useOperation } from "./shared";

const actions: Partial<Record<Status, string>> = {
  received: "Konfirmasi kain diterima",
  cutting: "Mulai pemotongan",
  sewing: "Mulai menjahit",
  packing: "Mulai mengemas",
  ready: "Tandai siap diserahkan",
  shipping: "Kirim dengan kurir",
  delivered: "Konfirmasi penyerahan",
};
function Progress({ order: o }: { order: Order }) {
  const { run, busy } = useOperation(o);
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const target = nextStatuses(o)[0];
  if (!target) return null;
  if (o.status === "paid")
    return (
      <div className="purchase">
        <div className="p-actions">
          <Button
            variant="secondary"
            onClick={() => dialog.current?.showModal()}
          >
            Tolak
          </Button>
          <dialog ref={dialog} className="sheet" aria-label="Tolak pesanan">
            <h2>Tolak pesanan ini?</h2>
            <label className="field">
              Alasan penolakan
              <textarea
                rows={3}
                maxLength={400}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <p>
              Dana dan poin dikembalikan dalam simulasi. Pelanggan akan melihat
              alasanmu.
            </p>
            <div className="sheet-buttons">
              <Button
                variant="secondary"
                onClick={() => dialog.current?.close()}
              >
                Batal
              </Button>
              <Button
                disabled={!reason.trim() || busy}
                onClick={() => {
                  dialog.current?.close();
                  void run({ target: "rejected", note: reason });
                }}
              >
                Tolak pesanan
              </Button>
            </div>
          </dialog>
          <Confirm
            label="Terima & buka Tech-Pack"
            title="Desain layak dikerjakan?"
            confirm="Terima pesanan"
            disabled={busy}
            onConfirm={() => run({ target: "accepted" }, "tech")}
          >
            <p>
              {titleOf(o)} · {rupiah(earnings(o.quote).makerNet)} upah bersih
            </p>
            <p>
              Pastikan alat dan waktu tersedia. Persetujuan pelanggan tetap
              wajib sebelum kain dipotong.
            </p>
          </Confirm>
        </div>
        <small>
          Estimasi upah bersih · {rupiah(earnings(o.quote).makerNet)}
        </small>
      </div>
    );
  if (target === "inspection")
    return (
      <div className="purchase">
        <Link className="action" href={path("check", o.id)}>
          Buka Pre-Cutting Check
        </Link>
      </div>
    );
  if (actorFor(target) === "buyer")
    return (
      <div className="purchase">
        <Link className="action" href={route("order", o.id)}>
          Lanjut sebagai Buyer demo
        </Link>
        <small>Menunggu tindakan pelanggan</small>
      </div>
    );
  const label = actions[target]!;
  return (
    <div className="purchase">
      <Confirm
        title={label + "?"}
        label={label}
        confirm="Simpan status"
        disabled={busy}
        onConfirm={() =>
          run({ target }, target === "received" ? "check" : "order")
        }
      >
        <p>
          Status {orderNumber(o)} akan berubah menjadi “{labels[target]}” dan
          muncul di notifikasi Buyer.
        </p>
      </Confirm>
    </div>
  );
}
export function Detail({ order: o }: { order: Order }) {
  const { commission, makerNet } = earnings(o.quote);
  const inspection = o.events.findLast((e) => e.status === "inspection");
  return (
    <>
      <div className="p-meta">
        <small>
          {orderNumber(o)} · {o.buyerName ?? "Buyer"}
        </small>
        <Badge order={o} />
      </div>
      <h2 className="p-title">{titleOf(o)}</h2>
      <Chat order={o} partner />
      <GarmentPair concept={o.concept} final={o.status === "completed"} />
      {o.status !== "paid" && !o.refund && (
        <Link className="p-technical" href={path("tech", o.id)}>
          <Scene name="pattern" />
          <strong>Buka AI Digital Tech-Pack</strong>
          <CaretRight />
        </Link>
      )}
      {o.status === "approved" && (
        <p className="p-benefit">
          Pola terbaru disetujui pelanggan. {inspection?.note}
        </p>
      )}
      {o.events.at(-1)?.note && o.status !== "paid" && (
        <blockquote>{o.events.at(-1)?.note}</blockquote>
      )}
      <Heading>Permintaan pelanggan</Heading>
      <Specifications
        concept={o.concept}
        measurements={o.measurements}
        paired
      />
      {o.note && <p>{o.note}</p>}
      <p className="hint">
        {o.handover === "direct"
          ? "Antar dan ambil langsung"
          : "Kurir lokal · Jemput dan antar"}{" "}
        · Kemasan kertas kraft
      </p>
      <Heading>Rincian pembayaran</Heading>
      <Breakdown price={o.quote} />
      {o.refund ? (
        <p className="p-benefit">
          Dikembalikan · {rupiah(o.refund.amount)} · Tanpa komisi
        </p>
      ) : (
        <div className="p-share">
          <p>
            Komisi {o.quote.commissionPercent}% jasa{" "}
            <span>−{rupiah(commission)}</span>
          </p>
          <p>
            Upah bersih mitra <strong>{rupiah(makerNet)}</strong>
          </p>
          <small>
            {o.settlement
              ? "Selesai"
              : o.status === "paid"
                ? "Estimasi jika diterima"
                : "Tertahan hingga konfirmasi Buyer"}{" "}
            · Simulasi
          </small>
        </div>
      )}
      <Heading>Progres pesanan</Heading>
      <ol className="timeline">
        {o.events
          .slice()
          .reverse()
          .map((event, i) => (
            <li key={i}>
              <Check weight="bold" />
              <div>
                <strong>{labels[event.status]}</strong>
                <small>
                  {dateLabel(event.at)} ·{" "}
                  {event.actor === "buyer" ? "Buyer" : "Mitra"}
                </small>
                {event.note && <p>{event.note}</p>}
              </div>
            </li>
          ))}
      </ol>
      <Progress order={o} />
    </>
  );
}
const checklist = [
  ["fibres", "Kekuatan serat dan bagian rapuh"],
  ["seams", "Kondisi jahitan dan sambungan"],
  ["dimensions", "Kecukupan kain untuk ukuran pola"],
] as const;
const choices = [
  ["safe", "Kain kuat, pola aman"],
  ["adjust", "Ajukan penyesuaian pola"],
  ["cancel", "Ajukan pembatalan escrow"],
] as const;
export function CheckFabric({ order: o }: { order: Order }) {
  const { busy, run } = useOperation(o);
  const [checks, setChecks] = useState({
    fibres: false,
    seams: false,
    dimensions: false,
  });
  const [decision, choose] = useState<Inspection["decision"]>();
  const [note, setNote] = useState("");
  const ready =
    !!decision && Object.values(checks).every(Boolean) && !!note.trim();
  const cancel = decision === "cancel";
  return (
    <>
      <div className="p-cover">
        <Scene name="weave" />
        <div>
          <small>{orderNumber(o)}</small>
          <h2>{titleOf(o)}</h2>
        </div>
      </div>
      <p className="p-reminder">
        Belum boleh dipotong. Periksa kain fisik dan tunggu persetujuan terbaru
        dari Buyer.
      </p>
      {o.status === "revision" && (
        <blockquote>Revisi pelanggan · {o.events.at(-1)?.note}</blockquote>
      )}
      <Link href={path("tech", o.id)} className="text-action">
        Tinjau Tech-Pack · v{(o.specs?.length ?? 0) + 1}
      </Link>
      <fieldset className="p-inspect">
        <legend>Yang sudah diperiksa</legend>
        {checklist.map(([key, label]) => (
          <label className="checkline" key={key}>
            <input
              type="checkbox"
              checked={checks[key]}
              onChange={(e) =>
                setChecks({ ...checks, [key]: e.target.checked })
              }
            />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset className="choices">
        <legend>Hasil pemeriksaan</legend>
        {choices.map(([key, label]) => (
          <label key={key}>
            <input
              type="radio"
              name="decision"
              checked={decision === key}
              onChange={() => choose(key)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="field">
        Catatan untuk pelanggan
        <textarea
          required
          rows={3}
          value={note}
          maxLength={400}
          placeholder={
            cancel
              ? "Mengapa kain tidak bisa diolah?"
              : decision === "adjust"
                ? "Misalnya, perkuat area rapuh dengan perca."
                : "Jelaskan kondisi bahan dan rencana potong."
          }
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className="purchase">
        <Confirm
          title={cancel ? "Ajukan pembatalan?" : "Kirim pola untuk disetujui?"}
          label={cancel ? "Ajukan pembatalan" : "Kirim ke pelanggan"}
          confirm="Kirim hasil"
          disabled={busy || !ready}
          onConfirm={() => {
            if (decision && ready)
              void run({
                target: cancel ? "cancelPending" : "inspection",
                note,
                inspection: {
                  ...checks,
                  decision,
                  specVersion: o.specs?.length ?? 0,
                },
              });
          }}
        >
          <p>{note}</p>
          <p>
            {cancel
              ? "Dana demo tetap tertahan sampai Buyer menyetujui pembatalan."
              : "Produksi terkunci sampai Buyer menyetujui pola ini."}
          </p>
        </Confirm>
        <small>
          {ready
            ? "Menunggu konfirmasi setelah dikirim"
            : "Lengkapi pemeriksaan, pilihan, dan catatan."}
        </small>
      </div>
    </>
  );
}
