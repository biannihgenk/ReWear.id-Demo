import { stories, collections } from "@/data/editorial";
import { newId } from "@/domain/id";
import { conceptInfo } from "@/domain/platform";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/controls";
import { visible, buyTemplate } from "@/domain/platform";
import { catalog, looks, rupiah } from "@/data/catalog";
import { hasAccess, selectTemplate } from "@/domain/buyer";
import {
  Art,
  DesignCard,
  Empty,
  Heading,
  route,
  Save,
  useMakerParam,
} from "./shared";
import { useBuyer } from "./state";
import { CrownSimple, MagnifyingGlass, Sparkle, X } from "./icons";

const categories = ["Semua", ...new Set(catalog.map((item) => item.category))];
const modes = ["Semua desain", "Gratis", "Premium", "Inspirasi gaya"];
export function Catalog() {
  const params = useSearchParams();
  const makerParam = useMakerParam();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "Semua");
  const [collection, setCollection] = useState(params.get("collection") ?? "");
  const [mode, setMode] = useState(
    params.get("mode") === "looks"
      ? "Inspirasi gaya"
      : (params.get("mode") ?? "Semua desain"),
  );
  useEffect(() => {
    const filters = new URLSearchParams({ view: "discover" });
    if (mode !== "Semua desain") filters.set("mode", mode);
    if (category !== "Semua") filters.set("category", category);
    if (collection) filters.set("collection", collection);
    if (query) filters.set("q", query);
    const next = "?" + filters.toString() + makerParam;
    if (window.location.search !== next)
      window.history.replaceState(null, "", next);
  }, [category, mode, query, makerParam, collection]);
  const editorial = mode === "Inspirasi gaya";
  const { state } = useBuyer();
  const items = visible(state).filter((item) => {
    if (!item.published) return false;
    if (
      (mode === "Gratis" && item.price) ||
      (mode === "Premium" && !item.price) ||
      (editorial && !looks.includes(item.id))
    )
      return false;
    if (category !== "Semua" && category !== item.category) return false;
    const story = stories[item.id];
    if (editorial && collection && story?.collection !== collection)
      return false;
    const terms = [
      story?.collection,
      story?.title,
      story?.styling,
      item.source,
      item.tip,
      item.complexity,
      item.title,
      item.style,
      item.material,
      item.category,
      item.detail,
    ]
      .join(" ")
      .toLowerCase();
    return query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => terms.includes(word));
  });
  function reset() {
    setCollection("");
    setQuery("");
    setCategory("Semua");
    setMode("Semua desain");
  }
  return (
    <>
      <div className="search">
        <MagnifyingGlass size={22} aria-hidden />
        <input
          type="search"
          aria-label="Cari desain"
          placeholder="Cari jaket, batik, streetwear…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button aria-label="Hapus pencarian" onClick={() => setQuery("")}>
            <X />
          </button>
        )}
      </div>
      <div className="chips" aria-label="Jenis desain" role="group">
        {modes.map((value) => (
          <button
            key={value}
            aria-pressed={value === mode}
            onClick={() => {
              setCollection("");
              setMode(value);
              setCategory("Semua");
            }}
          >
            {value === "Premium" && <CrownSimple weight="fill" aria-hidden />}
            {value}
          </button>
        ))}
      </div>
      {editorial && (
        <div className="chips" role="group" aria-label="Koleksi tematik">
          {["", ...collections].map((name) => (
            <button
              key={name}
              aria-pressed={collection === name}
              onClick={() => setCollection(name)}
            >
              {name || "Semua koleksi"}
            </button>
          ))}
        </div>
      )}
      <div className="section-head">
        <h2>
          {editorial ? "Inspirasi gaya" : "Template"}{" "}
          <span className="count">({items.length})</span>
        </h2>
        <select
          aria-label="Kategori"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((name) => (
            <option key={name} value={name}>
              {name === "Semua" ? "Semua kategori" : name}
            </option>
          ))}
        </select>
      </div>
      {items.length ? (
        <div className="design-grid">
          {items.map((item) => (
            <DesignCard key={item.id} item={item} look={editorial} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>Belum ada desain yang cocok.</p>
          <Button onClick={reset}>Hapus filter</Button>
        </div>
      )}
    </>
  );
}
export function Detail({ id }: { id: string }) {
  const makerParam = useMakerParam();
  const { state, update, notify } = useBuyer();
  const item = visible(state).find((t) => t.id === id);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!item)
    return (
      <Empty href={route("discover")} label="Cari desain">
        Desain tidak ditemukan.
      </Empty>
    );
  const access = hasAccess(state, item);
  const story = stories[item.id];
  const look = !!story;
  async function useTemplate() {
    if (!item) return;
    const next = await update((s) => selectTemplate(s, item));
    if (next.draft.template === item.id)
      router.push(route("studio") + makerParam);
  }
  return (
    <>
      <div className={look ? "gallery paired" : "gallery"}>
        <Art template id={item.id} alt={item.title} />
        {look && (
          <Art id={"look-" + item.id} alt={"Inspirasi gaya " + item.title} />
        )}
        <Save id={item.id} title={item.title} />
      </div>
      <div className="detail">
        <p className="meta">
          {item.style} · {item.material} ·{" "}
          {item.price
            ? access
              ? "Premium terbuka"
              : "Premium " + rupiah(item.price)
            : "Gratis"}
        </p>
        <h2>{item.title}</h2>
        <p>{item.detail}</p>
        {story && (
          <p>
            <strong>
              {story.title} · {story.collection}
            </strong>
            <br />
            {story.styling}
          </p>
        )}
        {item.source && (
          <details>
            <summary>Transformasi · {item.complexity}</summary>
            <div className="compare">
              <figure>
                <Art id={"old-" + item.id} alt={item.source} />
                <figcaption>Sebelum</figcaption>
              </figure>
              <figure>
                <Art template id={item.id} alt={item.title} />
                <figcaption>Sesudah</figcaption>
              </figure>
            </div>
            <p>
              {item.source} · {item.material}
            </p>
            <p>{item.tip}</p>
          </details>
        )}
        {access ? (
          <Button onClick={useTemplate}>
            <Sparkle size={20} aria-hidden />
            Pakai di Studio AI
          </Button>
        ) : (
          <Button onClick={() => dialog.current?.showModal()}>
            <CrownSimple size={20} aria-hidden />
            Buka template · {rupiah(item.price)}
          </Button>
        )}
      </div>
      <dialog ref={dialog} aria-labelledby="unlock-title">
        <h2 id="unlock-title">Buka {item.title}?</h2>
        <p className="my-4">
          Harga contoh {rupiah(item.price)}. Ini simulasi tanpa pembayaran.
          Template akan tersimpan di koleksimu.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Batal
          </Button>
          <Button
            onClick={async () => {
              dialog.current?.close();
              const key = newId();
              const result = await update((s) =>
                buyTemplate(s, item, key, Date.now()),
              );
              notify(
                result.owned.includes(item.id)
                  ? "Template premium terbuka"
                  : "Periksa harga atau status akun.",
              );
            }}
          >
            Konfirmasi simulasi
          </Button>
        </div>
      </dialog>
      <Heading to={route("discover")}>Coba juga</Heading>
      <div className="tiles">
        {visible(state)
          .filter((c) => c.published && c.id !== item.id)
          .sort(
            (a, b) =>
              Number(
                !!story && stories[b.id]?.collection === story.collection,
              ) -
                Number(
                  !!story && stories[a.id]?.collection === story.collection,
                ) ||
              Number(b.category === item.category) -
                Number(a.category === item.category),
          )
          .slice(0, 2)
          .map((c) => (
            <DesignCard key={c.id} item={c} />
          ))}
      </div>
    </>
  );
}
export function Library({ history }: { history: boolean }) {
  const { state } = useBuyer();
  const [mode, setMode] = useState("Semua");
  const items = state.saved
    .map((key) => visible(state).find((t) => t.id === key))
    .filter(
      (item) =>
        !!item && (mode === "Semua" || (mode === "Premium" && !!item.price)),
    );
  const concepts = state.history.filter(
    (c) => history || (mode !== "Premium" && state.saved.includes(c.id)),
  );
  return (
    <>
      {!history && (
        <div className="chips">
          {["Semua", "Hasil Studio", "Premium"].map((name) => (
            <button
              key={name}
              aria-pressed={mode === name}
              onClick={() => setMode(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <Heading
        to={route(history ? "saved" : "history")}
        label={history ? "Koleksi" : "Riwayat"}
      >
        {history ? "Hasil Studio AI" : "Desain tersimpan"}
      </Heading>
      <div className="design-grid">
        {concepts.map((c) => {
          const design = conceptInfo(c);
          return (
            <article className="design-card" key={c.id}>
              <Link href={route("result", c.id)}>
                <div className="photo">
                  <Art id={design.id} snapshot={c} />
                </div>
                <h3>{design.title}</h3>
                <div className="meta">
                  {c.example ? "Contoh" : c.prediction ? "Gemini" : "Studio"} ·
                  v{c.edition ?? 1} ·{" "}
                  {new Date(c.created).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </Link>
              <Save id={c.id} title={design.title} />
            </article>
          );
        })}
        {!history &&
          items.map((item) => item && <DesignCard key={item.id} item={item} />)}
      </div>
      {!concepts.length &&
        (history || !items.length) &&
        (history || mode === "Hasil Studio" ? (
          <Empty href={route("studio")} label="Buka Studio AI">
            {history
              ? "Riwayat desainmu masih kosong."
              : "Simpan hasil Studio favoritmu di sini."}
          </Empty>
        ) : (
          <Empty href={route("discover")} label="Cari inspirasi">
            Ketuk ikon penanda di foto untuk menyimpan desain.
          </Empty>
        ))}
    </>
  );
}
