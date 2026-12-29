import { newId } from "@/domain/id";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/controls";
import { businessRules } from "@/config/business";
import {
  buyerOrders,
  makerName,
  primaryMaker,
  type Ticket,
} from "@/domain/commerce";
import {
  openTicket,
  communications,
  provideInformation,
  ticketStatus,
  ticketLabels,
  updateTicket,
  warrantyEnd,
  type TicketUpdate,
} from "@/domain/business";
import { dateLabel, orderNumber, useCommerce } from "../commerce/common";
import { Heading, PhotoView, route } from "../buyer/shared";
import { path, titleOf } from "../partner/shared";
import type { Photo } from "@/domain/buyer";
import { Picker } from "./shared";

function Conversation({
  ticket: t,
  partner,
  selected,
}: {
  ticket: Ticket;
  partner: boolean;
  selected: boolean;
}) {
  const { c, commit, notify } = useCommerce();
  const [text, set] = useState("");
  const status = ticketStatus(t);
  const [answer, respond] = useState("");
  const { timeline, latest } = communications(c, t);
  const actor = partner ? "Mitra" : "Buyer";
  const canReply =
    latest &&
    status !== "closed" &&
    status !== "resolved" &&
    !t.responses?.some((a) => a.request === latest && a.actor === actor);
  const o = c.orders.find((o) => o.id === t.orderId);
  const next: Record<string, TicketUpdate["status"]> = {
    open: "responded",
    responded: "repair",
    repair: "resolved",
    resolved: "closed",
  };
  const action = next[status];
  const enabled =
    action &&
    o?.makerId === primaryMaker &&
    (partner ? status !== "resolved" : status === "resolved");
  async function send() {
    if (!action) return;
    const message = partner ? text : "Penyelesaian dikonfirmasi pelanggan.";
    const result = await commit((data) =>
      updateTicket(
        data,
        t.id,
        t.updates?.length ?? 0,
        partner ? "partner" : "buyer",
        { status: action, message, at: Date.now() },
      ),
    );
    const ticket = result.tickets.find((x) => x.id === t.id);
    notify(
      ticket && ticketStatus(ticket) === action
        ? "Tiket diperbarui"
        : "Periksa kembali status tiket.",
    );
    set("");
  }
  return (
    <details open={selected} className="b-ticket">
      <summary>
        {t.kind === "warranty" ? "Revisi" : "Keluhan"} ·{" "}
        {o ? orderNumber(o) : "Umum"} · {ticketLabels[status]}
      </summary>
      <small>
        {dateLabel(t.at)} · #{t.id.slice(0, 8)}
      </small>
      <p>{t.message}</p>
      {t.evidence && <PhotoView photo={t.evidence} />}
      {o && (
        <Link
          className="text-action"
          href={partner ? path("order", o.id) : route("order", o.id)}
        >
          {titleOf(o)} · Detail pesanan
        </Link>
      )}
      {timeline.map((line, i) => (
        <blockquote key={i}>
          <strong>
            {line.title} · {dateLabel(line.at)}
          </strong>
          <p>{line.text}</p>
        </blockquote>
      ))}
      {canReply && (
        <div className="stack">
          <label className="field">
            Informasi tambahan
            <textarea
              value={answer}
              maxLength={500}
              onChange={(e) => respond(e.target.value)}
            />
          </label>
          <Button
            disabled={!answer.trim()}
            onClick={async () => {
              await commit((data) =>
                provideInformation(
                  data,
                  t.id,
                  latest,
                  actor,
                  answer,
                  Date.now(),
                ),
              );
              respond("");
            }}
          >
            Jawab Admin
          </Button>
        </div>
      )}
      {enabled && (
        <div className="stack">
          {partner && (
            <label className="field">
              Respons mitra
              <textarea
                rows={2}
                maxLength={500}
                value={text}
                onChange={(e) => set(e.target.value)}
              />
            </label>
          )}
          <Button disabled={partner && !text.trim()} onClick={send}>
            {
              {
                responded: "Kirim respons",
                repair: "Mulai penanganan",
                resolved: "Ajukan penyelesaian",
                closed: "Konfirmasi selesai",
              }[action]
            }
          </Button>
        </div>
      )}
      {partner && status === "resolved" && (
        <Link className="text-action" href={route("help", t.orderId)}>
          Lanjut sebagai Buyer demo
        </Link>
      )}
    </details>
  );
}
export function Tickets({
  partner = false,
  id = "",
}: {
  partner?: boolean;
  id?: string;
}) {
  const { c, commit, notify } = useCommerce();
  const orders = buyerOrders(c);
  const [orderId, select] = useState(id);
  const [message, set] = useState("");
  const [evidence, attach] = useState<Photo>();
  const [warranty, toggle] = useState(false);
  const [now] = useState(() => Date.now());
  const [busy, wait] = useState(false);
  const [key, reset] = useState(0);
  const order = orders.find((o) => o.id === orderId);
  const tickets = c.tickets.filter(
    (t) =>
      !partner ||
      orders.some((o) => o.id === t.orderId && o.makerId === primaryMaker),
  );
  const valid =
    order?.settlement &&
    now <= warrantyEnd(order) &&
    !tickets.some(
      (t) =>
        t.orderId === orderId &&
        t.kind === "warranty" &&
        ticketStatus(t) !== "closed",
    );
  async function submit() {
    wait(true);
    const ticket: Ticket = {
      id: newId(),
      orderId,
      message: message.trim(),
      evidence,
      at: Date.now(),
      kind: warranty ? "warranty" : "help",
    };
    const data = await commit((data) => openTicket(data, ticket));
    wait(false);
    if (!data.tickets.some((t) => t.id === ticket.id)) {
      notify("Periksa batas garansi dan tiket aktif.");
      return;
    }
    set("");
    attach(undefined);
    reset(key + 1);
    toggle(false);
    notify("Tiket tersimpan");
  }
  return (
    <>
      {!partner && (
        <>
          <Heading>Bantuan & pengaduan</Heading>
          <p className="micro">
            Garansi revisi 2×24 jam setelah pesanan selesai · Toleransi ±
            {businessRules.measurementToleranceCm} cm. Gunakan data contoh.
          </p>
          <label className="field">
            Pesanan
            <select
              value={orderId}
              onChange={(e) => {
                select(e.target.value);
                toggle(false);
              }}
            >
              <option value="">Pertanyaan umum</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {orderNumber(o)} · {titleOf(o)}
                </option>
              ))}
            </select>
          </label>
          {valid && (
            <label className="checkline">
              <input
                type="checkbox"
                checked={warranty}
                onChange={(e) => toggle(e.target.checked)}
              />
              Ajukan garansi revisi hingga {dateLabel(warrantyEnd(order))}
            </label>
          )}
          {order?.makerId !== primaryMaker && (
            <p className="hint">
              Tiket tersimpan lokal. Respons lintas peran tersedia untuk pesanan
              {makerName(c, primaryMaker)}.
            </p>
          )}
          <label className="field">
            Jelaskan kendalamu
            <textarea
              rows={3}
              value={message}
              maxLength={600}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <Picker
            key={key}
            label="Bukti foto (opsional)"
            photo={evidence}
            onChange={attach}
          />
          <div className="stack">
            <Button disabled={busy || !message.trim()} onClick={submit}>
              Simpan tiket demo
            </Button>
          </div>
        </>
      )}
      <Heading>Riwayat tiket</Heading>
      {tickets.map((t) => (
        <Conversation
          ticket={t}
          key={t.id}
          partner={partner}
          selected={id === t.orderId || id === t.id}
        />
      ))}
      {!tickets.length && <p className="hint">Belum ada tiket.</p>}
    </>
  );
}
