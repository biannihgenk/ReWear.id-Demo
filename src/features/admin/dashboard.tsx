import { useState } from "react";
import Link from "next/link";
import { makers, rupiah } from "@/data/catalog";
import { analytics, activity, sum, streams } from "@/domain/analytics";
import { available, labels } from "@/domain/commerce";
import { ticketStatus } from "@/domain/business";
import { conceptInfo, verified } from "@/domain/platform";
import { Art } from "../buyer/shared";
import {
  Period,
  Export,
  Panel,
  path,
  stamp,
  useAdmin,
  Maker,
  Facts,
  Empty,
} from "./shared";
import { Kpis, Trend, Split, Bars } from "./charts";
import { Jobs } from "./operations";
import { Package, ShieldCheck, Storefront, Clock, CaretRight } from "./icons";
function Attention() {
  const { c, p } = useAdmin();
  const items = [
    [
      "Perlu validasi",
      "orders",
      "paid",
      c.orders.filter((o) => o.status === "paid").length,
      Package,
    ],
    [
      "Persetujuan pola",
      "orders",
      "inspection",
      c.orders.filter((o) => o.status === "inspection").length,
      Clock,
    ],
    [
      "Tiket terbuka",
      "quality",
      "active",
      c.tickets.filter((t) => ticketStatus(t) !== "closed").length,
      ShieldCheck,
    ],
    [
      "Kurasi mitra",
      "makers",
      "pending",
      makers.filter((m) => p.curation[m.id] === "pending").length,
      Storefront,
    ],
    ["Ditandai Admin", "orders", "flag", p.flags.length, Package],
  ] as const;
  return (
    <Panel title="Perlu perhatian" extra="adm-attention">
      {items.map(([label, view, status, n, Icon]) => (
        <Link key={label} href={path(view, "", "&status=" + status)}>
          <Icon />
          {label}
          <b>{n}</b>
          <CaretRight />
        </Link>
      ))}
      <small>
        Semua periode · Pencairan otomatis saat penerimaan dikonfirmasi.
      </small>
    </Panel>
  );
}
export function Dashboard({ report }: { report: boolean }) {
  const { c, s, now } = useAdmin(),
    [days, set] = useState(30);
  const d = analytics(s, now, days);
  const counts: Record<string, number> = {};
  for (const o of d.orders)
    counts[labels[o.status]] = (counts[labels[o.status]] ?? 0) + 1;
  const period = "&days=" + days;
  return (
    <>
      <div className="adm-controls">
        <Period days={days} set={set} />
        <Export rows={d.rows} />
      </div>
      <Kpis data={d} days={days} />
      <div className="adm-grid">
        <Trend data={d} report={report} />
        <Split data={d} days={days} />
      </div>
      {report ? (
        <Panel title="Pendapatan per sumber">
          <div className="adm-cells">
            {Object.entries(streams).map(([k, v]) => {
              const rows = d.rows.filter((r) => r.kind === k && r.amount > 0);
              return (
                <Link key={k} href={path("finance", "", period + "&kind=" + k)}>
                  {v}
                  <strong>{rupiah(sum(rows))}</strong>
                  {rows.length} transaksi
                </Link>
              );
            })}
          </div>
        </Panel>
      ) : (
        <div className="adm-grid">
          <Panel title="Pesanan terbaru" to={path("orders", "", period)}>
            <Jobs
              rows={d.orders
                .slice()
                .sort((a, b) => b.payment.at - a.payment.at)
                .slice(0, 5)}
              mini
            />
          </Panel>
          <Attention />
        </div>
      )}
      <div className="adm-grid">
        <Panel title="Kinerja ekosistem">
          <Facts
            items={{
              "Buyer aktif / total":
                d.activeBuyers.length + " / " + d.buyers.length,
              "Mitra terverifikasi / total":
                makers.filter((m) => verified(c, m.id)).length +
                " / " +
                makers.length,
              "Mitra tersedia": makers.filter((m) => available(c, m.id)).length,
              "Pesanan aktif saat ini": d.active.length,
              "Titipan saat ini": rupiah(d.escrow),
              "Rata-rata pesanan": rupiah(d.average),
              "Tingkat penyelesaian": d.orders.length
                ? (100 * d.completion).toFixed(1) + "%"
                : "—",
              "Rating periode": d.rating ? d.rating.toFixed(2) + " / 5" : "—",
            }}
          />
          <small>
            Buyer aktif memiliki aktivitas pesanan dalam periode ini dan akunnya
            aktif. Tingkat penyelesaian memakai pesanan yang dibayar dalam
            periode. Pembayaran adalah GMV bruto. Pendapatan mengikuti waktu
            pencatatan setiap transaksi.
          </small>
        </Panel>
        <Panel title="Status pesanan">
          {d.orders.length ? <Bars counts={counts} /> : <Empty />}
        </Panel>
      </div>
      <div className="adm-grid">
        <Panel title="Mitra dengan upah tertinggi" to={path("makers")}>
          {d.top.map((m) => (
            <div className="adm-line" key={m.id}>
              <Maker id={m.id} />
              <small>{m.orders} pesanan</small>
              <b>{rupiah(m.net)}</b>
            </div>
          ))}
        </Panel>
        <Panel title="Aktivitas terbaru" to={path("inbox")}>
          {activity(c)
            .slice(0, 5)
            .map((a) => (
              <Link
                key={a.key}
                className="adm-entry"
                href={path(a.entity, a.ref)}
              >
                {a.title}
                <small>{stamp(a.at)}</small>
              </Link>
            ))}
        </Panel>
      </div>
    </>
  );
}
export function Impact() {
  const { s, now } = useAdmin(),
    [days, set] = useState(30);
  const { completed } = analytics(s, now, days);
  const cats: Record<string, number> = {};
  for (const o of completed) {
    const k = conceptInfo(o.concept).category;
    cats[k] = (cats[k] ?? 0) + 1;
  }
  return (
    <>
      <div className="adm-controls">
        <Period days={days} set={set} />
      </div>
      <div className="adm-grid">
        <Panel title="Transformasi selesai">
          <Facts
            items={{
              "Hasil upcycling": completed.length,
              "Pakaian sumber (estimasi)": completed.reduce(
                (n, o) => n + o.concept.photos.length,
                0,
              ),
              "Mitra lokal terlibat": new Set(completed.map((o) => o.makerId))
                .size,
              "Eco-Points terbit": completed.reduce(
                (n, o) => n + o.settlement!.points,
                0,
              ),
            }}
          />
          <p>
            Satu hasil per pesanan selesai. Estimasi pakaian sumber
            mengasumsikan satu pakaian per foto awal. Jumlah unik belum
            diverifikasi.
          </p>
          <h3>Kategori hasil</h3>
          {completed.length ? <Bars counts={cats} /> : <Empty />}
        </Panel>
        <div className="adm-impact">
          <Art id="impact" alt="Lingkaran perca denim, batik, dan katun" />
        </div>
      </div>
      <Panel title="Pesanan yang dihitung">
        <Jobs rows={completed} />
      </Panel>
    </>
  );
}
