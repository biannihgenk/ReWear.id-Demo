import Link from "next/link";
import { useState } from "react";
import { makers, rupiah, designById } from "@/data/catalog";
import { business } from "@/domain/business";
import { primaryMaker, available, rating } from "@/domain/commerce";
import { curationLabels } from "@/domain/platform";
import { promotions } from "@/domain/administration";
import { makerTotals } from "@/domain/analytics";
import { PhotoView, Art } from "../buyer/shared";
import {
  Action,
  Back,
  Empty,
  Facts,
  History,
  Panel,
  path,
  stamp,
  useAdmin,
} from "./shared";
import { Jobs } from "./operations";
import { Complaints } from "./complaints";

export function Studio() {
  const { c, p, id } = useAdmin(),
    [checks, mark] = useState<string[]>([]);
  const m = makers.find((x) => x.id === id);
  if (!m) return <Empty />;
  const main = id === primaryMaker,
    profile = business(c).profile,
    bio = main ? profile : m,
    stats = rating(m, c),
    w = makerTotals(c, id);
  const status = p.curation[id]!,
    reviewed = checks.length === 4;
  const works = main
    ? business(c).works
    : m.portfolio.map((k) => ({
        id: k,
        title: designById(k)!.title,
        before: {
          name: "Awal",
          source:
            (
              { kawung: "jaket", ikat: "kemeja", boro: "jeans" } as Record<
                string,
                string
              >
            )[k] ?? "old-" + k,
        },
        after: { name: "Hasil", source: k },
      }));
  return (
    <>
      <Back view="makers" />
      <div className="adm-grid">
        <Panel
          title={bio.name}
          tools={<span className="adm-tag">{curationLabels[status]}</span>}
        >
          <div className="adm-studio">
            {main ? (
              <PhotoView photo={profile.studio} />
            ) : (
              <Art id={"atelier-" + id} />
            )}
          </div>
          <p>{bio.bio}</p>
          <Facts
            items={{
              Lokasi: bio.area,
              Layanan: bio.skill,
              "Harga mulai": rupiah(m.fee),
              Peralatan: main
                ? profile.equipment
                : "Mesin jahit & obras · demo",
              Rating: stats.value + " · " + stats.count + " ulasan",
              Upah: rupiah(w.net),
              Selesai:
                w.jobs.filter((o) => o.settlement).length +
                " / " +
                w.jobs.length,
              Ketersediaan: available(c, id) ? "Aktif" : "Nonaktif",
            }}
          />
          {promotions(c)
            .filter((t) => t.maker === id)
            .map((t) => (
              <Link
                key={t.id}
                className="adm-entry"
                href={path("promotions", t.id)}
              >
                Promosi hingga {stamp(t.until)}
              </Link>
            ))}
        </Panel>
        <Panel title="Kurasi mitra">
          <p>
            Periksa persyaratan sebelum menyetujui mitra. Revisi atau penolakan
            menghentikan pesanan baru.
          </p>
          {[
            "Identitas usaha & layanan",
            "Portofolio sebelum dan sesudah",
            "Kesiapan peralatan",
            "Standar jahitan & pemeriksaan kain",
          ].map((label) => (
            <label className="adm-check" key={label}>
              <input
                type="checkbox"
                checked={checks.includes(label)}
                onChange={(e) =>
                  mark(
                    e.target.checked
                      ? [...checks, label]
                      : checks.filter((x) => x !== label),
                  )
                }
              />
              {label}
            </label>
          ))}
          <div className="adm-actions">
            {(["verified", "revision", "rejected"] as const)
              .filter((k) => k !== status)
              .map((k) => (
                <Action
                  key={k}
                  cmd={{
                    entity: "makers",
                    action: "curate",
                    status: k,
                    reviewed,
                  }}
                  entity={id}
                  label={
                    {
                      verified: "Setujui mitra",
                      revision: "Minta revisi",
                      rejected: "Tolak mitra",
                    }[k]
                  }
                  primary={k === "verified"}
                  disabled={k === "verified" && !reviewed}
                  reason={k !== "verified"}
                />
              ))}
          </div>
        </Panel>
      </div>
      <Panel title="Portofolio · Sebelum dan sesudah">
        <div className="adm-gallery">
          {works.map((w) => (
            <figure key={w.id}>
              <div className="adm-pair">
                <PhotoView photo={w.before} />
                <PhotoView photo={w.after} />
              </div>
              <figcaption>{w.title}</figcaption>
            </figure>
          ))}
        </div>
      </Panel>
      <Panel title="Riwayat operasional">
        <Jobs rows={w.jobs} />
      </Panel>
      <div className="adm-grid">
        <Panel title="Ulasan">
          {m.reviews?.map((r) => (
            <article key={r.design}>
              <strong>
                {r.stars}/5 · {r.buyer}
              </strong>{" "}
              {r.comment}
              <small>Ulasan demo · {designById(r.design)?.title}</small>
            </article>
          ))}
          {w.jobs.map(
            (o) =>
              o.review && (
                <article key={o.id}>
                  <strong>
                    {o.review.stars}/5 · {o.buyerName}
                  </strong>{" "}
                  {o.review.comment}
                  <small>{o.review.reply}</small>
                </article>
              ),
          )}
        </Panel>
        <div>
          <Complaints />
          <History id={id} />
        </div>
      </div>
    </>
  );
}
