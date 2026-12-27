import Link from "next/link";
import { useState } from "react";
import { makers, rupiah } from "@/data/catalog";
import { business } from "@/domain/business";
import { primaryMaker, available, rating, makerName } from "@/domain/commerce";
import { customers, curationLabels, conceptInfo } from "@/domain/platform";
import { promotions } from "@/domain/administration";
import { customerConcepts, makerTotals, points } from "@/domain/analytics";
import { plans } from "@/config/business";
import {
  Action,
  Back,
  DataTable,
  Empty,
  Facts,
  Filters,
  History,
  Maker,
  Panel,
  Select,
  path,
  stamp,
  useAdmin,
} from "./shared";
import { Jobs } from "./operations";
import { Studio } from "./curation";
import { Complaints } from "./complaints";

export function People({ maker }: { maker: boolean }) {
  const { s, c, p, id, params, now } = useAdmin();
  const [q, set] = useState(""),
    [status, filter] = useState(params.get("status") ?? ""),
    [sort, by] = useState("name"),
    [plan, choose] = useState(params.get("plan") ?? "");
  if (id) return maker ? <Studio /> : <Customer />;
  const rows = (
    maker
      ? makers.map((m) => ({
          id: m.id,
          name: makerName(c, m.id)!,
          state: p.curation[m.id]!,
          extra: m.id === primaryMaker ? business(c).profile : m,
        }))
      : customers(s)
          .filter((b) => !plan || plan === b.plan)
          .map((b) => ({
            id: b.id,
            name: b.name,
            state: b.paused ? "paused" : "active",
            extra: b,
          }))
  )
    .filter(
      (r) =>
        (!status || r.state === status) &&
        [r.name, "skill" in r.extra ? r.extra.skill + " " + r.extra.area : ""]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .map((r) => ({
      ...r,
      jobs: c.orders.filter((o) => (maker ? o.makerId : o.buyerId) === r.id)
        .length,
    }))
    .sort((a, b) =>
      sort === "jobs"
        ? b.jobs - a.jobs
        : a.name.localeCompare(b.name) * (sort === "name" ? 1 : -1),
    );
  return (
    <Panel title={rows.length + (maker ? " mitra" : " buyer")}>
      <Filters
        value={q}
        set={set}
        placeholder={maker ? "Cari mitra atau keahlian" : "Cari buyer"}
      >
        <Select
          label="Status"
          value={status}
          set={filter}
          options={{
            "": "Semua status",
            ...(maker ? curationLabels : { active: "Aktif", paused: "Dijeda" }),
          }}
        />
        {!maker && (
          <Select
            label="Paket"
            value={plan}
            set={choose}
            options={{
              "": "Semua paket",
              free: "Free",
              premium: "Premium",
              ultra: "Ultra",
            }}
          />
        )}
        <Select
          label="Urutan"
          value={sort}
          set={by}
          options={{
            name: "Nama A–Z",
            reverse: "Nama Z–A",
            jobs: "Pesanan terbanyak",
          }}
        />
      </Filters>
      <DataTable
        count={rows.length}
        heads={
          maker
            ? ["Usaha", "Spesialisasi", "Kurasi", "Rating", "Upah", "Pesanan"]
            : ["Buyer", "Status", "Paket", "Kredit", "Pesanan"]
        }
      >
        {rows.map(({ id, name, jobs, extra }) => (
          <tr key={id}>
            {"skill" in extra ? (
              <>
                <td>
                  <Maker id={id} />
                  <small>
                    {extra.area} · {available(c, id) ? "Tersedia" : "Nonaktif"}{" "}
                    {promotions(c).some(
                      (t) =>
                        t.maker === id &&
                        t.until > now &&
                        !p.hidden.includes(id) &&
                        available(c, id),
                    ) && "· Sponsor"}
                  </small>
                </td>
                <td>{extra.skill}</td>
                <td>{curationLabels[p.curation[id]!]}</td>
                <td>
                  {
                    rating(
                      makers.find((m) => m.id === id)!,
                      c,
                    ).value
                  }
                </td>
                <td>{rupiah(makerTotals(c, id).net)}</td>
              </>
            ) : (
              <>
                <td>
                  <Link href={path("buyers", id)}>{name}</Link>
                </td>
                <td>{extra.paused ? "Dijeda" : "Aktif"}</td>
                <td>{plans[extra.plan].name}</td>
                <td>{extra.plan === "ultra" ? "∞" : extra.credits}</td>
              </>
            )}
            <td>{jobs}</td>
          </tr>
        ))}
      </DataTable>
    </Panel>
  );
}
function Customer() {
  const { s, p, c, id } = useAdmin(),
    [delta, set] = useState("");
  const b = customers(s).find((b) => b.id === id);
  if (!b) return <Empty />;
  const jobs = c.orders.filter((o) => o.buyerId === id),
    sales = p.sales.filter((x) => x.buyer === id);
  return (
    <>
      <Back view="buyers" />
      <Panel
        title={b.name}
        tools={
          <Action
            label={b.paused ? "Aktifkan akun" : "Jeda akun"}
            cmd={{ entity: "buyers", action: "account" }}
            entity={id}
          >
            <p>
              Pesanan aktif tetap bisa ditangani. Akun yang dijeda tidak dapat
              membuat desain atau transaksi baru.
            </p>
          </Action>
        }
      >
        <Facts
          items={{
            Akun: b.paused ? "Dijeda" : "Aktif",
            Paket: plans[b.plan].name,
            "Kredit AI": b.plan === "ultra" ? "Tanpa batas" : b.credits,
            "Eco-Points": points(jobs),
          }}
        />
        {b.plan !== "ultra" && (
          <div className="adm-actions">
            <input
              type="number"
              step="1"
              placeholder="Jumlah, misalnya +5 atau -2"
              aria-label="Perubahan kredit"
              value={delta}
              onChange={(e) => set(e.target.value)}
            />
            <Action
              primary
              label="Sesuaikan kredit"
              cmd={{
                entity: "buyers",
                action: "credits",
                delta: Number(delta),
              }}
              entity={id}
              disabled={
                !Number(delta) ||
                !Number.isInteger(Number(delta)) ||
                b.credits + Number(delta) < 0 ||
                b.credits + Number(delta) > 10000
              }
              onDone={() => set("")}
            >
              <p>Saldo baru {b.credits + Number(delta)} kredit.</p>
            </Action>
          </div>
        )}
      </Panel>
      <Panel title="Riwayat pesanan">
        <Jobs rows={jobs} />
      </Panel>
      <div className="adm-grid">
        <Panel title="Penggunaan AI">
          {customerConcepts(s, id).map((d) => (
            <article key={d.id}>
              {conceptInfo(d).title}
              <small>
                {stamp(d.created)} · {d.mode}
              </small>
            </article>
          ))}
        </Panel>
        <div>
          <Panel title="Pembelian digital">
            {sales.map((r) => (
              <Link
                className="adm-entry"
                key={r.id}
                href={path("finance", r.id)}
              >
                {r.title} · {rupiah(r.amount)}
                <small>{stamp(r.at)}</small>
              </Link>
            ))}
            {!sales.length && <Empty />}
          </Panel>
          <Complaints />
          <History id={id} />
        </div>
      </div>
    </>
  );
}
