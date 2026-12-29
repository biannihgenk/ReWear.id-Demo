import { newId } from "@/domain/id";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { catalog, rupiah, styles, materials } from "@/data/catalog";
import { validTemplate, type Template } from "@/domain/platform";
import { Art } from "../buyer/shared";
import { Picker } from "../business/shared";
import {
  Action,
  Back,
  Empty,
  Filters,
  History,
  Panel,
  Select,
  path,
  stamp,
  useAdmin,
} from "./shared";
import { Plus } from "./icons";

export function Templates() {
  const { p, id } = useAdmin(),
    [q, set] = useState(""),
    [mode, filter] = useState(""),
    [category, pick] = useState("");
  const cats = [...new Set(catalog.map((t) => t.category))];
  const options = Object.fromEntries(cats.map((k) => [k, k]));
  if (id) return <Editor id={id} cats={cats} />;
  const rows = p.templates
    .filter(
      (t) =>
        t.title.toLowerCase().includes(q.toLowerCase().trim()) &&
        (!category || category === t.category) &&
        (!mode ||
          (
            {
              free: !t.price,
              premium: !!t.price,
              draft: !t.published,
              live: t.published,
            } as Record<string, boolean>
          )[mode]),
    )
    .map((t) => ({
      ...t,
      count: p.sales.filter((r) => r.kind === "template" && r.product === t.id)
        .length,
    }))
    .sort((a, b) => b.count - a.count);
  return (
    <Panel
      title={rows.length + " template"}
      tools={
        <Link className="solid" href={path("templates", "new")}>
          <Plus />
          Tambah template
        </Link>
      }
    >
      <Filters value={q} set={set} placeholder="Cari template">
        <Select
          label="Kategori"
          value={category}
          set={pick}
          options={{ "": "Semua kategori", ...options }}
        />
        <Select
          label="Jenis template"
          value={mode}
          set={filter}
          options={{
            "": "Semua jenis",
            free: "Gratis",
            premium: "Premium",
            draft: "Draf",
            live: "Terbit",
          }}
        />
      </Filters>
      <small>
        {rows.filter((t) => !t.price).length} gratis ·{" "}
        {rows.filter((t) => t.price).length} premium · Diurutkan berdasarkan
        pembelian
      </small>
      <div className="adm-gallery">
        {rows.map((t) => (
          <Link key={t.id} href={path("templates", t.id)}>
            <Art template id={t.id} alt="" />
            <b>{t.title}</b>
            {t.price ? rupiah(t.price) : "Gratis"}
            <small>
              {t.published ? "Terbit" : "Draf"} · {t.category} · {t.count}{" "}
              terjual
            </small>
          </Link>
        ))}
      </div>
      {!rows.length && <Empty />}
    </Panel>
  );
}
function Editor({ id, cats }: { id: string; cats: string[] }) {
  const { p } = useAdmin(),
    router = useRouter(),
    existing = p.templates.find((t) => t.id === id);
  const [t, set] = useState<Template>(
    () =>
      existing ?? {
        title: "",
        detail: "",
        id: "custom-" + newId(),
        category: "Jaket",
        style: styles[0]!,
        material: materials[0]!,
        price: 0,
        revision: -1,
        published: false,
      },
  );
  if (!existing && id !== "new") return <Empty />;
  const valid = validTemplate(t),
    sales = p.sales.filter((x) => x.kind === "template" && x.product === id);
  function done() {
    router.push(path("templates"));
  }
  return (
    <>
      <Back view="templates" />
      <div className="adm-grid">
        <Panel title={existing ? "Edit template" : "Template baru"}>
          <label>
            Judul template
            <input
              value={t.title}
              maxLength={65}
              onChange={(e) => set({ ...t, title: e.target.value })}
            />
          </label>
          <label>
            Petunjuk desain
            <textarea
              value={t.detail}
              maxLength={600}
              onChange={(e) => set({ ...t, detail: e.target.value })}
            />
          </label>
          {(
            [
              ["category", "Kategori", cats],
              ["material", "Bahan", materials],
              ["style", "Gaya", styles],
            ] as const
          ).map(([key, label, opts]) => (
            <label key={key}>
              {label}
              <select
                value={t[key]}
                onChange={(e) => set({ ...t, [key]: e.target.value })}
              >
                {opts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Harga (Rp) · 0 untuk gratis
            <input
              type="number"
              value={Number.isFinite(t.price) ? t.price : ""}
              min="0"
              max="10000000"
              onChange={(e) => set({ ...t, price: e.target.valueAsNumber })}
            />
          </label>
          <p>
            Harga berlaku untuk pembelian berikutnya. Pemilik tetap bisa memakai
            template yang ditarik.
          </p>
          <div className="adm-actions">
            {[false, true].map((live) => (
              <Action
                key={String(live)}
                primary={live}
                entity={t.id}
                reason={false}
                cmd={{
                  action: "save",
                  entity: "templates",
                  template: { ...t, published: live },
                }}
                disabled={!valid}
                onDone={done}
                label={
                  live
                    ? existing?.published
                      ? "Simpan perubahan"
                      : "Terbitkan template"
                    : existing?.published
                      ? "Tarik dari katalog"
                      : "Simpan draf"
                }
              />
            ))}
          </div>
        </Panel>
        <div>
          <Panel title="Pratinjau">
            <Picker
              label="Unggah pratinjau"
              photo={
                t.preview ??
                (existing ? { name: t.title, source: t.id } : undefined)
              }
              onChange={(preview) => set((old) => ({ ...old, preview }))}
            />
            <small>JPG, PNG, WebP · Maksimal 8 MB</small>
            <p>
              {sales.length} pembelian ·{" "}
              {rupiah(sales.reduce((n, x) => n + x.amount, 0))}
            </p>
            {sales.map((r) => (
              <Link
                key={r.id}
                className="adm-entry"
                href={path("finance", r.id)}
              >
                {stamp(r.at)} · {rupiah(r.amount)}
              </Link>
            ))}
          </Panel>
          <History id={id} />
        </div>
      </div>
    </>
  );
}
