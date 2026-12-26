import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  designById,
  makerById,
  makers,
  rupiah,
  type Maker,
} from "@/data/catalog";
import { beginCheckout, rating } from "@/domain/commerce";
import type { Concept } from "@/domain/buyer";
import { Button } from "@/components/ui/controls";
import { Art, Heading, route } from "../buyer/shared";
import {
  CaretRight,
  ClockCounterClockwise,
  MagnifyingGlass,
  MapPin,
  Star,
  SealCheck,
} from "../buyer/icons";
import { useCommerce } from "./common";

const before: Record<string, string> = {
  kawung: "jaket",
  ikat: "kemeja",
  boro: "jeans",
};
const makerLink = (maker: Maker, concept?: Concept) =>
  route("maker", maker.id) + (concept ? "&concept=" + concept.id : "");
const score = (m: Maker, d?: Concept) =>
  d
    ? Number(m.portfolio.includes(d.design)) * 2 +
      Number(d.material === m.material)
    : 0;
export function MakerRow({
  maker,
  concept,
}: {
  maker: Maker;
  concept?: Concept;
}) {
  const { c } = useCommerce();
  const params = useSearchParams();
  const back =
    params.get("view") === "makers"
      ? "&back=" + encodeURIComponent(params.toString())
      : "";
  return (
    <Link className="maker-row" href={makerLink(maker, concept) + back}>
      <Art id={maker.id} />
      <div>
        <div className="indicators">
          {maker.sponsor && <small className="sponsor">Sponsor</small>}
          {score(maker, concept) > 0 && <small>Cocok untukmu</small>}
        </div>
        <h3>{maker.name}</h3>
        <p>{maker.skill}</p>
        <span className="meta">
          <Star weight="fill" aria-hidden />
          {rating(maker, c).value} · {maker.area}
        </span>
        <small>
          Mulai {rupiah(maker.fee)} · {maker.days} hari
        </small>
      </div>
      <CaretRight aria-hidden />
    </Link>
  );
}
export function Marketplace({ id }: { id: string }) {
  const { state, c } = useCommerce();
  const location = useSearchParams();
  const [params, setParams] = useState(() => new URLSearchParams(location));
  const design = state.history.find((d) => d.id === params.get("concept"));
  const query = params.get("q") ?? "";
  const category = params.get("specialty") ?? "Semua";
  const sort = params.get("sort") ?? "Rekomendasi";
  const area = params.get("area") ?? "";
  const affordable = params.has("budget");
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
    window.history.replaceState(null, "", "?" + next.toString());
  }
  const items = makers
    .filter(
      (m) =>
        (!area || m.area === area) &&
        (!affordable || m.fee <= 55000) &&
        (category === "Semua" || m.skill.includes(category)) &&
        [
          m.name,
          m.area,
          m.skill,
          m.material,
          ...m.portfolio.map((key) => designById(key)?.title),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => {
      if (sort === "Harga terendah") return a.fee - b.fee;
      if (sort === "Rating tertinggi")
        return rating(b, c).stars - rating(a, c).stars;
      if (sort === "Paling cepat") return parseInt(a.days) - parseInt(b.days);
      return (
        score(b, design) - score(a, design) ||
        Number(b.sponsor) - Number(a.sponsor)
      );
    });
  const maker = makerById(id);
  if (maker) return <MakerProfile maker={maker} selected={design} />;
  return (
    <>
      {design ? (
        <Link className="resume" href={route("result", design.id)}>
          <Art id={design.design} />
          <span>
            Mitra untuk<strong>{designById(design.design)?.title}</strong>
            {design.material} · {design.style}
          </span>
          <CaretRight aria-hidden />
        </Link>
      ) : (
        <div className="market-banner">
          <Art id="atelier-sari" />
          <h2>
            Penjahit lokal
            <br />
            di Malang
          </h2>
        </div>
      )}
      <div className="search">
        <MagnifyingGlass aria-hidden size={22} />
        <input
          aria-label="Cari penjahit"
          type="search"
          placeholder="Cari nama, layanan, atau lokasi"
          value={query}
          onChange={(e) => filter("q", e.target.value)}
        />
      </div>
      <div className="chips">
        {["Semua", "Batik", "Denim", "Sulam", "Rajut"].map((key) => (
          <button
            key={key}
            aria-pressed={category === key}
            onClick={() => filter("specialty", key)}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="filters">
        <select
          aria-label="Lokasi"
          value={area}
          onChange={(e) => filter("area", e.target.value)}
        >
          <option value="">Semua area</option>
          {makers.map((m) => (
            <option key={m.id}>{m.area}</option>
          ))}
        </select>
        <select
          aria-label="Urutkan mitra"
          value={sort}
          onChange={(e) => filter("sort", e.target.value)}
        >
          {[
            "Rekomendasi",
            "Rating tertinggi",
            "Harga terendah",
            "Paling cepat",
          ].map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
      </div>
      <label className="checkline">
        <input
          type="checkbox"
          checked={affordable}
          onChange={(e) => filter("budget", e.target.checked ? "1" : "")}
        />
        Jasa hingga Rp55.000
      </label>
      <p className="micro">
        Mitra fiktif · Foto ilustrasi AI · Sponsor menandai promosi berbayar.
      </p>
      {items.map((m) => (
        <MakerRow key={m.id} maker={m} concept={design} />
      ))}
      {!items.length && (
        <div className="empty">
          <p>Belum ada penjahit yang cocok.</p>
          <Button
            onClick={() => {
              const next = new URLSearchParams({ view: "makers" });
              if (design) next.set("concept", design.id);
              setParams(next);
              window.history.replaceState(null, "", "?" + next.toString());
            }}
          >
            Atur ulang filter
          </Button>
        </div>
      )}
    </>
  );
}
function MakerProfile({
  maker,
  selected,
}: {
  maker: Maker;
  selected?: Concept;
}) {
  const { state, c, commit } = useCommerce();
  const router = useRouter();
  const [designId, setDesignId] = useState(
    selected?.id ?? state.history[0]?.id,
  );
  const design = state.history.find((d) => d.id === designId);
  const [work, setWork] = useState(maker.portfolio[0]!);
  const reviews = c.orders.filter((o) => o.makerId === maker.id && o.review);
  const stats = rating(maker, c);
  async function start() {
    if (!design) return;
    const id = crypto.randomUUID();
    const next = await commit((data) =>
      beginCheckout(data, design.id, maker.id, id),
    );
    const draft = next.drafts.find(
      (d) => d.conceptId === design.id && d.makerId === maker.id,
    );
    if (draft) router.push(route("checkout", draft.id));
  }
  return (
    <>
      <div className="atelier">
        <Art id={"atelier-" + maker.id} />
        <Art id={maker.id} alt={maker.name} />
      </div>
      <div className="profile-info">
        <span className="micro">
          Profil fiktif · Foto ilustrasi AI{maker.sponsor ? " · Sponsor" : ""}
        </span>
        <h2>{maker.name}</h2>
        <div className="meta">
          <Star weight="fill" aria-hidden />
          {stats.value} ({stats.count} ulasan)
          <MapPin aria-hidden />
          {maker.area}
        </div>
        <p>{maker.bio}</p>
        <div className="meta">
          <ClockCounterClockwise aria-hidden />
          {maker.days} hari · Mulai {rupiah(maker.fee)}
        </div>
      </div>
      <Heading>Layanan</Heading>
      <div className="tags">
        {[
          ...maker.skill.split(" & "),
          "Cek kondisi kain",
          "Penyesuaian ukuran",
        ].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <Heading>Karya pilihan</Heading>
      <div className="compare">
        <figure>
          <Art id={before[work] ?? "old-" + work} alt="Pakaian awal" />
          <figcaption>Sebelum</figcaption>
        </figure>
        <figure>
          <Art id={work} alt={designById(work)?.title} />
          <figcaption>Sesudah</figcaption>
        </figure>
      </div>
      <div className="chips wrap">
        {maker.portfolio.map((item) => (
          <button
            key={item}
            aria-pressed={work === item}
            onClick={() => setWork(item)}
          >
            {designById(item)?.title}
          </button>
        ))}
      </div>
      <Heading>Ulasan pelanggan</Heading>
      {reviews.map((order) => (
        <div key={order.id} className="testimonial">
          <strong>Ulasanmu · {order.review!.stars}/5</strong>
          <p>{order.review!.comment}</p>
        </div>
      ))}
      <div className="testimonial">
        <strong>
          <SealCheck weight="fill" aria-hidden />
          Pelanggan demo · 5/5
        </strong>
        <p>{maker.testimonial}</p>
      </div>
      <Heading>Desain untuk dijahit</Heading>
      {design ? (
        <div className="design-select">
          <Art id={design.design} />
          <select
            aria-label="Pilih hasil Studio"
            value={design.id}
            onChange={(e) => setDesignId(e.target.value)}
          >
            {state.history.map((item, i) => (
              <option key={item.id} value={item.id}>
                {designById(item.design)?.title} · #{state.history.length - i}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="hint">
          Buat satu konsep di Studio untuk memesan jasa {maker.name}.
        </p>
      )}
      <div className="purchase">
        {design && (
          <small>
            {designById(design.design)?.title} · {design.material}
          </small>
        )}
        {design ? (
          <Button onClick={start}>Pesan dengan penjahit ini</Button>
        ) : (
          <Link
            className="action"
            href={route("studio") + "&maker=" + maker.id}
          >
            Buat desain di Studio AI
          </Link>
        )}
      </div>
    </>
  );
}
