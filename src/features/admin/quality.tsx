import Link from "next/link";
import { useState } from "react";
import { makerName, orderCode } from "@/domain/commerce";
import { communications, ticketLabels, ticketStatus } from "@/domain/business";
import { businessRules as rules } from "@/config/business";
import { PhotoView } from "../buyer/shared";
import {
  Action,
  Back,
  DataTable,
  Empty,
  History,
  Panel,
  Select,
  path,
  stamp,
  useAdmin,
} from "./shared";

export function Quality() {
  const { c, id, params } = useAdmin();
  const [status, filter] = useState(params.get("status") ?? "");
  const rows = c.tickets.filter(
    (t) =>
      !status ||
      (status === "active"
        ? ticketStatus(t) !== "closed"
        : ticketStatus(t) === status),
  );
  if (!id)
    return (
      <Panel
        title="Tiket layanan"
        tools={
          <Select
            label="Status tiket"
            value={status}
            set={filter}
            options={{ "": "Semua status", active: "Aktif", ...ticketLabels }}
          />
        }
      >
        <DataTable
          heads={["Tiket", "Prioritas", "Pesanan", "Buyer", "Mitra", "Status"]}
          count={rows.length}
        >
          {rows.map((t) => {
            const o = c.orders.find((o) => o.id === t.orderId);
            return (
              <tr key={t.id}>
                <td>
                  <Link href={path("quality", t.id)}>
                    {t.kind === "warranty" ? "Garansi" : "Keluhan"}
                    <small>{stamp(t.at)}</small>
                  </Link>
                </td>
                <td>{t.kind === "warranty" ? "Tinggi" : "Normal"}</td>
                <td>{o ? orderCode(o.id) : "Umum"}</td>
                <td>{o?.buyerName ?? c.name}</td>
                <td>{o ? makerName(c, o.makerId) : "—"}</td>
                <td>{ticketLabels[ticketStatus(t)]}</td>
              </tr>
            );
          })}
        </DataTable>
      </Panel>
    );
  const t = c.tickets.find((t) => t.id === id);
  if (!t) return <Empty />;
  const o = c.orders.find((o) => o.id === t.orderId),
    stage = ticketStatus(t);
  return (
    <>
      <Back view="quality" />
      <div className="adm-grid">
        <Panel title={"Tiket · " + ticketLabels[stage]}>
          <small>
            {stamp(t.at)} · {o?.buyerName ?? c.name}
          </small>
          <p>{t.message}</p>
          {t.evidence && (
            <div className="adm-evidence">
              <PhotoView photo={t.evidence} />
            </div>
          )}
          {o && (
            <Link className="outline" href={path("orders", o.id)}>
              {orderCode(o.id)} · {makerName(c, o.makerId)}
            </Link>
          )}
          {communications(c, t).timeline.map((u, i) => (
            <article key={i}>
              <b>{u.title}</b>
              <small>{stamp(u.at)}</small>
              <p>{u.text}</p>
            </article>
          ))}
        </Panel>
        <Panel title="Penanganan">
          <p>
            Garansi {rules.warrantyHours} jam · Toleransi ±
            {rules.measurementToleranceCm} cm. Solusi layanan tidak mengubah
            pembayaran atau progres produksi.
          </p>
          {stage !== "closed" && (
            <div className="adm-actions">
              <Action
                cmd={{ entity: "quality", action: "note" }}
                entity={id}
                label="Catatan internal"
              />
              {stage !== "resolved" && (
                <Action
                  cmd={{ entity: "quality", action: "request" }}
                  entity={id}
                  label="Minta informasi"
                />
              )}
              <Action
                primary
                cmd={{
                  entity: "quality",
                  action: stage === "resolved" ? "close" : "resolve",
                }}
                entity={id}
                label={stage === "resolved" ? "Tutup tiket" : "Ajukan solusi"}
              >
                <p>
                  Catatan terlihat oleh pihak terkait. Pastikan penyelesaian
                  sudah ditinjau.
                </p>
              </Action>
            </div>
          )}
        </Panel>
      </div>
      <History id={id} />
    </>
  );
}
