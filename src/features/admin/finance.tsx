import Link from "next/link";
import { useState } from "react";
import {
  analytics,
  customerConcepts,
  ledger,
  sum,
  isRevenue,
  kinds,
  makerTotals,
} from "@/domain/analytics";
import { promotions } from "@/domain/administration";
import { makers, rupiah } from "@/data/catalog";
import { available, makerName } from "@/domain/commerce";
import { customers } from "@/domain/platform";
import { plans, type Plan } from "@/config/business";
import {
  Action,
  Back,
  DataTable,
  Empty,
  Export,
  Facts,
  Filters,
  History,
  Maker,
  Panel,
  Period,
  Select,
  path,
  stamp,
  useAdmin,
} from "./shared";

export function Finance() {
  const { s, c, now, id, params } = useAdmin();
  const [days, set] = useState(Number(params.get("days")) || 0),
    [kind, filter] = useState(params.get("kind") ?? ""),
    [q, search] = useState("");
  const d = analytics(s, now, days);
  const rows = d.rows.filter(
    (r) =>
      (!kind || (kind === "revenue" ? isRevenue(r) : kind === r.kind)) &&
      (r.id + " " + r.label).toLowerCase().includes(q.trim().toLowerCase()),
  );
  if (id) {
    const r = ledger(c).find((e) => e.id === id);
    return (
      <>
        <Back view="finance" />
        {r ? (
          <Panel title={kinds[r.kind]}>
            <Facts
              items={{
                Referensi: r.id,
                Waktu: stamp(r.at),
                Nominal: rupiah(r.amount),
                Status: "Tercatat · simulasi",
                Keterangan: r.label,
                Klasifikasi: isRevenue(r)
                  ? "Pendapatan platform"
                  : kinds[r.kind],
              }}
            />
            <Link className="outline" href={path(r.entity, r.ref)}>
              Buka sumber transaksi
            </Link>
          </Panel>
        ) : (
          <Empty />
        )}
      </>
    );
  }
  return (
    <>
      <div className="adm-controls">
        <Period days={days} set={set} />
        <Export rows={rows} />
      </div>
      <Panel title="Arus dana periode">
        <Facts
          items={{
            "GMV bruto": rupiah(d.gmv),
            Pendapatan: rupiah(d.income),
            "Upah cair": rupiah(sum(d.rows, "release")),
            Refund: rupiah(sum(d.rows, "refund")),
            Penarikan: rupiah(sum(d.rows, "payout")),
            "Titipan aktif saat ini": rupiah(d.escrow),
          }}
        />
        <small>
          Titipan mencakup pembayaran aktif sejak dibayar. Escrow mitra hanya
          bagian upah sejak validasi. Upah dan komisi berasal dari pembagian
          jasa saat selesai. Setiap jenis dihitung terpisah.
        </small>
      </Panel>
      <Panel
        title="Buku transaksi"
        tools={
          <small>
            {rows.length} catatan {kind && "· " + rupiah(sum(rows))}
          </small>
        }
      >
        <Filters value={q} set={search} placeholder="Cari transaksi">
          <Select
            label="Jenis transaksi"
            options={{
              "": "Semua jenis",
              revenue: "Pendapatan platform",
              ...kinds,
            }}
            value={kind}
            set={filter}
          />
        </Filters>
        <DataTable
          count={rows.length}
          heads={["Jenis", "Keterangan", "Tanggal", "Nominal"]}
        >
          {rows.map((e) => (
            <tr key={e.id}>
              <td>
                <Link href={path("finance", e.id)}>
                  {kinds[e.kind]}
                  <small>{e.id.slice(0, 14)}</small>
                </Link>
              </td>
              <td>{e.label}</td>
              <td>{stamp(e.at)}</td>
              <td>{rupiah(e.amount)}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <Panel title="Saldo mitra saat ini">
        <DataTable
          count={makers.length}
          heads={["Mitra", "Upah cair", "Escrow mitra", "Tersedia"]}
        >
          {makers.map((m) => {
            const w = makerTotals(c, m.id);
            return (
              <tr key={m.id}>
                <td>
                  <Maker id={m.id} />
                </td>
                <td>{rupiah(w.net)}</td>
                <td>{rupiah(w.held)}</td>
                <td>{rupiah(w.available)}</td>
              </tr>
            );
          })}
        </DataTable>
        <small>
          Promosi Studio Perca memotong saldo. Promosi mitra pendukung
          disimulasikan sebagai pembayaran langsung.
        </small>
      </Panel>
    </>
  );
}
export function Products() {
  const { s, p } = useAdmin(),
    buyers = customers(s);
  const rows = p.sales
    .filter((x) => x.kind === "subscription")
    .sort((a, b) => b.at - a.at);
  return (
    <>
      <Panel title="Paket Studio AI">
        <div className="adm-cells">
          {(Object.keys(plans) as Plan[]).map((k) => (
            <Link key={k} href={path("buyers", "", "&plan=" + k)}>
              {plans[k].name} · {rupiah(plans[k].price)}
              <strong>{buyers.filter((b) => b.plan === k).length} buyer</strong>
              {plans[k].credits
                ? plans[k].credits + " kredit desain"
                : "Konsep tanpa batas"}
            </Link>
          ))}
        </div>
        <small>
          Harga simulasi per aktivasi. Premium memakai kuota ReWear Plus. Tanpa
          tagihan otomatis.
        </small>
      </Panel>
      <Panel title="Aktivasi dan perubahan paket">
        <DataTable
          count={rows.length}
          heads={["Buyer", "Paket", "Waktu", "Harga"]}
        >
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <Link href={path("buyers", r.buyer)}>
                  {buyers.find((b) => b.id === r.buyer)?.name}
                </Link>
              </td>
              <td>{r.title}</td>
              <td>{stamp(r.at)}</td>
              <td>
                <Link href={path("finance", r.id)}>{rupiah(r.amount)}</Link>
              </td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <Panel title="Pemakaian Studio">
        <DataTable
          count={buyers.length}
          heads={["Buyer", "Paket", "Konsep", "Sisa kredit"]}
        >
          {buyers.map((b) => (
            <tr key={b.id}>
              <td>
                <Link href={path("buyers", b.id)}>{b.name}</Link>
              </td>
              <td>{plans[b.plan].name}</td>
              <td>{customerConcepts(s, b.id).length}</td>
              <td>{b.plan === "ultra" ? "Tanpa batas" : b.credits}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}
export function Promotions() {
  const { c, p, id, now } = useAdmin(),
    rows = promotions(c);
  const status = (t: (typeof rows)[number]) =>
    t.until <= now
      ? "Berakhir"
      : p.hidden.includes(t.maker)
        ? "Dijeda"
        : !available(c, t.maker)
          ? "Tidak tersedia"
          : "Aktif";
  if (id) {
    const row = rows.find((t) => t.id === id);
    if (!row) return <Empty />;
    const hidden = p.hidden.includes(row.maker);
    return (
      <>
        <Back view="promotions" />
        <Panel title={makerName(c, row.maker)!}>
          <Facts
            items={{
              Penempatan: "Sponsor · Rekomendasi marketplace",
              Pembayaran: rupiah(row.amount) + " · Lunas",
              Aktivasi: stamp(row.at),
              "Berlaku hingga": stamp(row.until),
              Status: status(row),
            }}
          />
          <div className="adm-actions">
            <Action
              label={hidden ? "Lanjutkan promosi" : "Jeda promosi"}
              disabled={row.until <= now}
              cmd={{ entity: "promotions", action: "placement" }}
              entity={row.maker}
            >
              <p>
                Memengaruhi seluruh masa tayang aktif mitra ini. Periode dan
                pembayaran tetap.
              </p>
            </Action>
            <Link className="outline" href={path("finance", row.id)}>
              Detail pembayaran
            </Link>
            <Link className="outline" href="/buyer?view=makers">
              Lihat di marketplace
            </Link>
          </div>
        </Panel>
        <History id={row.maker} />
      </>
    );
  }
  return (
    <Panel title="Riwayat penempatan">
      <DataTable
        count={rows.length}
        heads={["Mitra", "Penempatan", "Aktivasi", "Hingga", "Harga", "Status"]}
      >
        {rows.map((t) => (
          <tr key={t.id}>
            <td>
              <Maker id={t.maker} />
            </td>
            <td>
              <Link href={path("promotions", t.id)}>Sponsor · Detail</Link>
            </td>
            <td>{stamp(t.at)}</td>
            <td>{stamp(t.until)}</td>
            <td>{rupiah(t.amount)}</td>
            <td>{status(t)}</td>
          </tr>
        ))}
      </DataTable>
    </Panel>
  );
}
