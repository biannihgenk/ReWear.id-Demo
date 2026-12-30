import { newId } from "@/domain/id";
import { verified, paused, platform, conceptInfo } from "@/domain/platform";
import { Gallery, useStudio } from "../business/shared";
import { Reviews } from "../business/reputation";
import { business, promotionEnd } from "@/domain/business";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { designById, makers, rupiah, type Maker } from "@/data/catalog";
import {
  beginCheckout,
  rating,
  primaryMaker,
  available,
} from "@/domain/commerce";
import type { Concept } from "@/domain/buyer";
import { Button } from "@/components/ui/controls";
import { Art, Heading, route, PhotoView } from "../buyer/shared";
import {
  CaretRight,
  ClockCounterClockwise,
  MagnifyingGlass,
  MapPin,
  Star,
} from "../buyer/icons";
import { dateLabel, useCommerce } from "./common";

const before: Record<string, string> = {
  kawung: "jaket",
  ikat: "kemeja",
  boro: "jeans",
};
const makerLink = (maker: Maker, concept?: Concept) =>
  route("maker", maker.id) + (concept ? "&concept=" + concept.id : "");
const score = (m: Maker, d?: Concept) =>
  d
    ? Number(!d.sketch && m.portfolio.includes(d.design)) * 2 +
      Number(d.material === m.material) +
      Number(
        m.portfolio.some(
          (id) => designById(id)?.category === conceptInfo(d).category,
        ),
      ) +
      Number(
        !!d.prediction?.advice?.technique
          .toLowerCase()
          .includes(m.skill.split(" ")[0]!.toLowerCase()),
      )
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
      {maker.id === primaryMaker ? (
        <PhotoView photo={business(c).profile.portrait} />
      ) : (
        <Art id={maker.id} />
      )}
      <div>
        <div className="indicators">
          {maker.id === primaryMaker && (
            <small>{available(c, maker.id) ? "Mitra utama" : "Dijeda"}</small>
          )}
          {maker.sponsor && available(c, maker.id) && (
            <small className="sponsor">Sponsor</small>
          )}
          {score(maker, concept) > 0 && <small>Cocok untukmu</small>}
        </div>
        <h3>{maker.name}</h3>
        <p>{maker.skill}</p>
        {concept && score(maker, concept) > 0 && (
          <small>
            {maker.portfolio.some(
              (id) =>
                designById(id)?.category === conceptInfo(concept).category,
            )
              ? "Portofolio serupa · " + conceptInfo(concept).category
              : maker.material === concept.material
                ? "Berpengalaman dengan " + concept.material
                : "Teknik sesuai · " + maker.skill}
          </small>
        )}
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
  const studio = useStudio();
  const [now] = useState(() => Date.now());
  const { secondaryPromo, hidden } = platform(c);
  const directory = makers
    .filter((m) => verified(c, m.id))
    .map((m) =>
      m.id === studio.id
        ? studio
        : {
            ...m,
            sponsor:
              m.id === secondaryPromo.maker &&
              secondaryPromo.until > now &&
              !hidden.includes(m.id),
          },
    );
  const items = directory
    .filter(
      (m) =>
        (!area || m.area === area) &&
        (!affordable || m.fee <= 55000) &&
        (category === "Semua" || m.skill.includes(category)) &&
        [
          m.name,
          m.area,
          m.bio,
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
        Number(available(c, b.id)) - Number(available(c, a.id)) ||
        score(b, design) - score(a, design) ||
        Number(b.id === primaryMaker) - Number(a.id === primaryMaker) ||
        rating(b, c).stars - rating(a, c).stars ||
        a.fee - b.fee ||
        Number(b.sponsor) - Number(a.sponsor)
      );
    });
  const maker = directory.find((m) => m.id === id);
  if (id && !maker)
    return (
      <div className="empty">
        Mitra belum terverifikasi.
        <Link className="action" href={route("makers")}>
          Cari mitra lain
        </Link>
      </div>
    );
  if (maker) return <MakerProfile maker={maker} selected={design} />;
  return (
    <>
      {design ? (
        <Link className="resume" href={route("result", design.id)}>
          <Art snapshot={design} id={design.design} />
          <span>
            Mitra untuk<strong>{conceptInfo(design)?.title}</strong>
            {design.material} · {design.style}
          </span>
          <CaretRight aria-hidden />
        </Link>
      ) : studio.sponsor &&
        available(c, studio.id) &&
        !query &&
        !area &&
        !affordable &&
        category === "Semua" &&
        sort === "Rekomendasi" ? (
        <Link
          href={
            makerLink(studio) + "&back=" + encodeURIComponent(params.toString())
          }
          className="market-banner featured-studio"
        >
          <PhotoView photo={business(c).profile.studio} />
          <h2>
            <small>Sponsor · Mitra pilihan</small>
            {studio.name}
            <span>
              Lihat karya <CaretRight aria-hidden />
            </span>
          </h2>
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
          placeholder="Cari penjahit atau layanan"
          value={query}
          onChange={(e) => filter("q", e.target.value)}
        />
      </div>
      <div className="chips">
        {[
          "Semua",
          "Batik",
          "Denim",
          "Sulam",
          "Rajut",
          "Tenun",
          "Blazer",
          "Permak",
          "Gaun",
          "Tas",
          "Patchwork",
        ].map((key) => (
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
          {[...new Set(directory.map((m) => m.area))].map((area) => (
            <option key={area}>{area}</option>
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
        Coba dua peran dengan {studio.name}. Mitra lain memakai simulasi
        bantuan. Sponsor menandai promosi berbayar.
      </p>
      {design && available(c, primaryMaker) && (
        <Link className="text-action" href={route("consult", design.id)}>
          Konsultasi desain dengan {studio.name}
        </Link>
      )}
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
  const primary = maker.id === primaryMaker;
  const profile = business(c).profile;
  const stats = rating(maker, c);
  async function start() {
    if (!design) return;
    const id = newId();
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
        {primary ? (
          <PhotoView photo={profile.studio} />
        ) : (
          <Art id={"atelier-" + maker.id} />
        )}
        {primary ? (
          <PhotoView photo={profile.portrait} />
        ) : (
          <Art id={maker.id} alt={maker.name} />
        )}
      </div>
      <div className="profile-info">
        <span className="micro">
          Profil fiktif · Demo
          {maker.sponsor && available(c, maker.id) ? " · Sponsor" : ""}
          {primary &&
            maker.sponsor &&
            profile.available &&
            " hingga " + dateLabel(promotionEnd(business(c)))}
        </span>
        <h2>{maker.name}</h2>
        <div className="meta">
          <Star weight="fill" aria-hidden />
          {stats.value} ({stats.count} ulasan)
          <MapPin aria-hidden />
          {maker.area}
        </div>
        <p>{maker.bio}</p>
        {primary && (
          <p className="micro">
            {profile.experience} · {profile.equipment}
          </p>
        )}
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
      {primary ? (
        <Gallery />
      ) : (
        <>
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
        </>
      )}
      <Heading>Desain untuk dijahit</Heading>
      {design && (
        <Link
          className="text-action"
          href={route("studio") + "&maker=" + maker.id}
        >
          Buat desain di Studio AI
        </Link>
      )}
      {design ? (
        <div className="design-select">
          <Art snapshot={design} id={design.design} />
          <select
            aria-label="Pilih hasil Studio"
            value={design.id}
            onChange={(e) => setDesignId(e.target.value)}
          >
            {state.history.map((item, i) => (
              <option key={item.id} value={item.id}>
                {conceptInfo(item)?.title} · #{state.history.length - i}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="hint">
          Buat satu konsep di Studio untuk memesan jasa {maker.name}.
        </p>
      )}
      {primary && design && available(c, primaryMaker) && (
        <Link className="text-action" href={route("consult", design.id)}>
          Konsultasi desain dengan {maker.name}
        </Link>
      )}
      <Heading>Ulasan pelanggan</Heading>
      <Reviews makerId={maker.id} />
      {paused(c) ? (
        <p className="hint">Akun dijeda</p>
      ) : !available(c, maker.id) ? (
        <div className="purchase">
          <Link
            className="action"
            href={route("makers") + (design ? "&concept=" + design.id : "")}
          >
            Dijeda · Cari mitra lain
          </Link>
        </div>
      ) : (
        <div className="purchase">
          {design && (
            <small>
              {conceptInfo(design)?.title} · {design.material}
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
      )}
    </>
  );
}
