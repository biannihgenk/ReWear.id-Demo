import { Chat } from "../commerce/chat";
import Link from "next/link";
import { useState } from "react";
import { makers, rupiah } from "@/data/catalog";
import {
  earnings,
  labels,
  makerName,
  orderCode,
  type Order,
} from "@/domain/commerce";
import { conceptInfo, customers } from "@/domain/platform";
import { period } from "@/domain/analytics";
import { Pattern } from "../partner/tech";
import { Art, PhotoView } from "../buyer/shared";
import {
  Action,
  Back,
  DataTable,
  Empty,
  Facts,
  Filters,
  History,
  Panel,
  Period,
  Select,
  path,
  stamp,
  useAdmin,
} from "./shared";

export function Jobs({
  rows,
  mini = false,
}: {
  rows: Order[];
  mini?: boolean;
}) {
  const { c, p } = useAdmin();
  return (
    <DataTable
      heads={
        mini
          ? ["Pesanan", "Buyer", "Status", "Nilai"]
          : ["Pesanan", "Buyer", "Mitra", "Dibayar", "Status", "Nilai"]
      }
      count={rows.length}
    >
      {rows.map((o) => (
        <tr key={o.id}>
          <td>
            <Link className="adm-name" href={path("orders", o.id)}>
              <Art snapshot={o.concept} id={o.concept.design} />
              <span>
                {orderCode(o.id)}
                {p.flags.includes(o.id) ? " ⚑" : ""}
                <small>{conceptInfo(o.concept).title}</small>
              </span>
            </Link>
          </td>
          <td>{o.buyerName ?? c.name}</td>
          {!mini && (
            <>
              <td>{makerName(c, o.makerId)}</td>
              <td>{stamp(o.payment.at)}</td>
            </>
          )}
          <td>
            <span
              className="adm-tag"
              data-state={o.refund ? "error" : o.settlement ? "done" : o.status}
            >
              {labels[o.status]}
            </span>
          </td>
          <td>{rupiah(o.payment.amount)}</td>
        </tr>
      ))}
    </DataTable>
  );
}
export function Orders() {
  const { c, p, params, s, id, now } = useAdmin();
  const [q, set] = useState(""),
    [status, filter] = useState(params.get("status") ?? ""),
    [buyer, choose] = useState(""),
    [maker, pick] = useState(""),
    [days, range] = useState(Number(params.get("days")) || 0),
    [sort, by] = useState("latest");
  if (id) {
    const order = c.orders.find((o) => o.id === id);
    return order ? <Detail o={order} /> : <Empty />;
  }
  const rows = c.orders
    .filter(
      (o) =>
        (!status ||
          (status === "flag" ? p.flags.includes(o.id) : o.status === status)) &&
        (!maker || o.makerId === maker) &&
        (!buyer || o.buyerId === buyer) &&
        o.payment.at >= period(now, days) &&
        [o.id, orderCode(o.id), o.buyerName, conceptInfo(o.concept).title]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "highest"
        ? b.payment.amount - a.payment.amount
        : (sort === "latest" ? 1 : -1) * (b.payment.at - a.payment.at),
    );
  return (
    <Panel
      title={rows.length + " pesanan"}
      tools={
        <small>
          {rows.filter((o) => o.settlement).length} selesai ·{" "}
          {rows.filter((o) => !o.refund && !o.settlement).length} aktif
        </small>
      }
    >
      <Filters value={q} set={set} placeholder="Cari ID atau desain">
        <Select
          label="Status pesanan"
          options={{ "": "Semua status", flag: "Ditandai", ...labels }}
          value={status}
          set={filter}
        />
        <Select
          label="Buyer"
          options={{
            "": "Semua buyer",
            ...Object.fromEntries(customers(s).map((b) => [b.id, b.name])),
          }}
          value={buyer}
          set={choose}
        />
        <Select
          label="Mitra"
          options={{
            "": "Semua mitra",
            ...Object.fromEntries(
              makers.map((m) => [m.id, makerName(c, m.id)!]),
            ),
          }}
          value={maker}
          set={pick}
        />
        <Period days={days} set={range} />
        <Select
          label="Urutan"
          options={{
            latest: "Terbaru",
            first: "Terlama",
            highest: "Nilai tertinggi",
          }}
          value={sort}
          set={by}
        />
      </Filters>
      <Jobs rows={rows} />
    </Panel>
  );
}
function Detail({ o }: { o: Order }) {
  const { c, p } = useAdmin(),
    d = o.concept,
    split = earnings(o.quote);
  return (
    <>
      <Back view="orders" />
      <Chat order={o} admin />
      <Panel
        title={orderCode(o.id) + " · " + conceptInfo(d).title}
        tools={<span className="adm-tag">{labels[o.status]}</span>}
      >
        <Facts
          items={{
            Buyer: (
              <Link href={path("buyers", o.buyerId)}>
                {o.buyerName ?? c.name}
              </Link>
            ),
            Mitra: (
              <Link href={path("makers", o.makerId)}>
                {makerName(c, o.makerId)}
              </Link>
            ),
            Penyerahan: o.handover === "direct" ? "Langsung" : "Kurir",
            Bahan: d.material + " · " + d.style,
          }}
        />
        <div className="adm-actions">
          <Action
            label={p.flags.includes(o.id) ? "Hapus tanda" : "Tandai pesanan"}
            cmd={{ entity: "orders", action: "flag" }}
            entity={o.id}
          />
          <Action
            label="Catatan internal"
            cmd={{ entity: "orders", action: "note" }}
            entity={o.id}
          />
        </div>
      </Panel>
      <div className="adm-grid">
        <Panel title="Spesifikasi & Tech-Pack">
          <div className="adm-pair">
            {d.photos.map((photo, i) => (
              <figure key={i}>
                <PhotoView photo={photo} />
                <figcaption>Sebelum</figcaption>
              </figure>
            ))}
            <figure>
              <Art snapshot={d} id={d.design} />
              <figcaption>
                {d.prediction?.render ? "Konsep Gemini" : "Hasil simulasi"}
              </figcaption>
            </figure>
          </div>
          <p>{conceptInfo(d).detail}</p>
          <p>
            {[...d.changes, d.finish, d.prediction?.analysis, d.note, o.note]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <details>
            <summary>AI Digital Tech-Pack</summary>
            <Pattern order={o} />
          </details>
        </Panel>
        <Panel title="Alur pesanan">
          <ol className="adm-timeline">
            {o.events.map((e, i) => (
              <li key={i}>
                <b>{labels[e.status]}</b>
                <small>
                  {stamp(e.at)} · {e.actor === "buyer" ? "Buyer" : "Mitra"}
                </small>
                {e.inspection && (
                  <p>
                    Pre-Cutting Check · Serat, jahitan, dan kecukupan kain
                    diperiksa.
                  </p>
                )}
                {e.note && <p>{e.note}</p>}
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      <Panel title="Pembayaran & escrow">
        <Facts
          items={{
            Jasa: rupiah(o.quote.sewing),
            Bahan: rupiah(o.quote.material),
            Kurir: rupiah(o.quote.shipping),
            Diskon: rupiah(o.quote.discount),
            Pembayaran: (
              <Link href={path("finance", o.payment.id)}>
                {rupiah(o.payment.amount)}
              </Link>
            ),
            Titipan: o.refund
              ? "Dikembalikan"
              : o.settlement
                ? "Dilepas"
                : "Ditahan",
            ["Komisi " + o.quote.commissionPercent + "%"]: rupiah(
              o.settlement?.commission ?? 0,
            ),
            "Upah cair": rupiah(o.settlement?.makerNet ?? 0),
            "Eco-Points": o.settlement?.points ?? 0,
          }}
        />
        {!o.settlement && !o.refund && (
          <small>
            Estimasi upah setelah konfirmasi {rupiah(split.makerNet)}
          </small>
        )}
        {o.review && (
          <p>
            Ulasan {o.review.stars}/5 · {o.review.comment}
          </p>
        )}
        {c.tickets
          .filter((t) => t.orderId === o.id)
          .map((t) => (
            <Link className="adm-entry" key={t.id} href={path("quality", t.id)}>
              Tiket · {t.message}
            </Link>
          ))}
      </Panel>
      <History id={o.id} />
    </>
  );
}
