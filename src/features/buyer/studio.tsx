import { newId } from "@/domain/id";
import { conceptInfo } from "@/domain/platform";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { predict } from "./gemini";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/controls";
import { changes, materials, makerById, styles } from "@/data/catalog";
import {
  generate,
  hasAccess,
  manualMatch,
  selectTemplate,
  toggle,
  type Draft,
} from "@/domain/buyer";
import { visible, currentPlan } from "@/domain/platform";
import { makerName } from "@/domain/commerce";
import { useBuyer } from "./state";
import {
  Art,
  Empty,
  Heading,
  PhotoView,
  route,
  Save,
  useMakerParam,
} from "./shared";
import { Check, CrownSimple, Sparkle } from "./icons";
import { Upload } from "./upload";

function TemplatePicker() {
  const { state, update } = useBuyer();
  const router = useRouter();
  const makerParam = useMakerParam();
  const selected = visible(state).find((t) => t.id === state.draft.template);
  return (
    <div className="rail templates">
      {visible(state)
        .sort(
          (a, b) =>
            Number(b.id === selected?.id) - Number(a.id === selected?.id),
        )
        .map((item) => {
          const locked = !hasAccess(state, item);
          const active = item.id === selected?.id;
          return (
            <button
              key={item.id}
              aria-pressed={active}
              onClick={(event) => {
                if (locked) {
                  router.push(
                    route("detail", item.id) + makerParam + "&from=studio",
                  );
                  return;
                }
                event.currentTarget.parentElement?.scrollTo(0, 0);
                void update((s) => selectTemplate(s, item));
              }}
            >
              <Art template id={item.id} />
              {item.title}
              {(locked || active) && (
                <span>
                  {locked ? (
                    <CrownSimple aria-label="Premium" weight="fill" />
                  ) : (
                    <Check aria-label="Terpilih" weight="bold" />
                  )}
                </span>
              )}
            </button>
          );
        })}
    </div>
  );
}
function Preferences() {
  const {
    state: { draft },
    update,
  } = useBuyer();
  const patch = (values: Partial<Draft>) =>
    update((s) => ({ ...s, draft: { ...s.draft, ...values } }));
  return (
    <>
      <h3>Gaya</h3>
      <div className="chips">
        {styles.map((style) => (
          <button
            key={style}
            aria-pressed={draft.style === style}
            onClick={() => patch({ style })}
          >
            {style}
          </button>
        ))}
      </div>
      <h3>Material pilihan</h3>
      <div className="swatches material">
        {materials.map((material, i) => (
          <button
            key={material}
            aria-pressed={draft.material === material}
            onClick={() => patch({ material })}
          >
            <Art id={["batik", "tenun", "denim", "cotton"][i]!} />
            {material}
          </button>
        ))}
      </div>
      <h3>Perubahan jahitan</h3>
      <div className="chips wrap">
        {changes.map((change) => (
          <button
            key={change}
            aria-pressed={draft.changes.includes(change)}
            onClick={() =>
              update((s) => ({
                ...s,
                draft: { ...s.draft, changes: toggle(s.draft.changes, change) },
              }))
            }
          >
            {change}
          </button>
        ))}
      </div>
      <label className="note">
        Potongan, warna & motif
        <textarea
          rows={2}
          maxLength={140}
          defaultValue={draft.finish}
          placeholder="Crop longgar, hijau zaitun, motif kawung"
          onChange={(e) => void patch({ finish: e.currentTarget.value })}
        />
      </label>
      <label className="note">
        Arahan tambahan
        <textarea
          defaultValue={draft.note}
          rows={3}
          maxLength={400}
          placeholder="Misalnya, pertahankan kerah dan tambahkan saku di bagian dalam."
          onChange={(e) => {
            const note = e.currentTarget.value;
            void patch({ note });
          }}
        />
      </label>
    </>
  );
}
export function Studio() {
  const { state, update } = useBuyer();
  const { draft, credits } = state;
  const unlimited = currentPlan(state.commerce) === "ultra";
  const router = useRouter();
  const maker = makerById(useSearchParams().get("maker") ?? "");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const lock = useRef(false);
  const template = visible(state).find((t) => t.id === draft.template);
  const mode = draft.mode;
  const ready = draft.photos.length > 0;
  const [engine, setEngine] = useState("local");
  const [canRender, allow] = useState(false);
  const [error, fail] = useState("");
  const code = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void fetch("/api/studio")
      .then((r) => r.json())
      .then((v) => allow(v.image === true))
      .catch(() => {});
  }, []);
  const automatic =
    mode === "Manual" || !template || !hasAccess(state, template);
  const reference = automatic ? manualMatch(draft, visible(state)) : template;
  async function create() {
    if (!ready || lock.current) return;
    lock.current = true;
    setLoading(true);
    fail("");
    try {
      const id = newId();
      const latest = await update((s) => s);
      const input = latest.draft;
      const selected = visible(latest).find(
        (t) => t.id === input.template && hasAccess(latest, t),
      );
      const draft: Draft = selected
        ? input
        : { ...input, mode: "Manual", template: null };
      const item = selected ?? manualMatch(draft, visible(latest));
      if (!hasAccess(latest, item))
        throw Error("Pilih template yang tersedia di katalog.");
      const prediction =
        engine === "local"
          ? undefined
          : await predict(
              id,
              draft,
              item.title,
              engine === "image",
              code.current?.value ?? "",
            );
      const created = Date.now();
      const next = await update((s) => {
        if (s.commerce.platform?.created !== latest.commerce.platform?.created)
          return s;
        const result = generate({ ...s, draft }, id, created, prediction);
        return { ...result, draft: s.draft };
      });
      if (!next.history.some((c) => c.id === id))
        throw Error("Periksa akses template dan saldo kreditmu.");
      router.push(route("result", id) + (maker ? "&maker=" + maker.id : ""));
    } catch (e) {
      fail(e instanceof Error ? e.message : "Konsep belum tersimpan.");
      lock.current = false;
      setLoading(false);
    }
  }
  return (
    <div className="studio">
      <p className="hint">
        Mulai dengan foto pakaianmu. Tanpa template, Studio memakai arahan
        manual.
      </p>
      {maker && (
        <p className="points-strip">
          Desain untuk {makerName(state.commerce, maker.id)}
        </p>
      )}
      <fieldset disabled={busy || loading}>
        <Heading>Pakaianmu</Heading>
        <Upload busy={busy} onBusy={setBusy} />
        <Heading
          to={route("discover") + (maker ? "&maker=" + maker.id : "")}
          label="Katalog"
        >
          Arah desain
        </Heading>
        <div className="segments">
          {(["Template", "Manual"] as const).map((label) => (
            <button
              key={label}
              aria-pressed={mode === label}
              onClick={() => {
                void update((s) => ({
                  ...s,
                  draft: {
                    ...s.draft,
                    mode: label,
                    template: label === "Manual" ? null : s.draft.template,
                  },
                }));
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === "Template" && <TemplatePicker />}
        <Preferences />
        <Heading>Metode desain</Heading>
        <div className="chips wrap">
          {Object.entries({
            local: "Konsep lokal",
            analysis: "Analisis Gemini",
            ...(canRender ? { image: "Gambar Gemini" } : {}),
          }).map(([value, label]) => (
            <button
              key={value}
              aria-pressed={engine === value}
              onClick={() => {
                fail("");
                setEngine(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {engine !== "local" && (
          <p className="hint">
            Foto pertama dan arahan desain dikirim ke Google. Gunakan foto
            pakaian tanpa wajah dan data pribadi.
          </p>
        )}
        {engine === "image" && (
          <label className="note">
            Kode akses gambar berbayar
            <input type="password" ref={code} autoComplete="off" />
          </label>
        )}
      </fieldset>
      {reference && (
        <div className="resume">
          <Art template id={reference.id} />
          <span>
            Referensi visual simulasi<strong>{reference.title}</strong>
          </span>
        </div>
      )}
      <p className="hint">
        {engine === "image"
          ? "Gemini akan mengedit foto pakaianmu."
          : engine === "analysis"
            ? "Gemini memberi rekomendasi teks. Gambar sesudah adalah referensi katalog."
            : "Simulasi lokal dengan referensi katalog. Foto tetap di browser."}
      </p>
      <div className="studio-action">
        {error && (
          <div role="alert" className="hint">
            {error}{" "}
            {engine !== "local" && (
              <button
                className="text-action"
                onClick={() => {
                  setEngine("local");
                  fail("");
                }}
              >
                Gunakan konsep lokal
              </button>
            )}
          </div>
        )}
        {!credits && !unlimited ? (
          <Link
            className="action"
            href={
              route("credits") +
              "&from=studio" +
              (maker ? "&maker=" + maker.id : "")
            }
          >
            Kredit habis · Isi ulang demo
          </Link>
        ) : (
          <Button disabled={!ready || busy || loading} onClick={create}>
            <Sparkle weight="fill" aria-hidden />
            {loading
              ? "Menyusun konsep…"
              : unlimited
                ? "Buat konsep · Ultra"
                : "Buat konsep · 1 kredit"}
          </Button>
        )}
        {!ready && credits > 0 && (
          <p className="hint">Tambahkan foto atau pilih pakaian contoh.</p>
        )}
      </div>
    </div>
  );
}
export function Result({ id }: { id: string }) {
  const { state, update } = useBuyer();
  const router = useRouter();
  const maker = makerById(useSearchParams().get("maker") ?? "");
  const [index, setIndex] = useState(0);
  const concept = state.history.find((c) => c.id === id);
  if (!concept)
    return (
      <Empty href={route("studio")} label="Ke Studio AI">
        Konsep ini tidak ditemukan.
      </Empty>
    );
  const item = conceptInfo(concept);
  const { photos, style, material, changes, note, template } = concept;
  return (
    <>
      <div className="section-head">
        <h2>{item.title}</h2>
        <Save id={id} title={item.title} />
      </div>
      <div className="compare">
        <figure>
          <PhotoView photo={photos[index]!} />
          <figcaption>Sebelum</figcaption>
        </figure>
        <figure>
          <Art id={item.id} alt={item.title} snapshot={concept} />
          <figcaption>
            {concept.prediction?.render
              ? "Sesudah · Gemini"
              : "Sesudah · Simulasi"}
          </figcaption>
        </figure>
      </div>
      {photos.length > 1 && (
        <div className="chips">
          {photos.map((_, i) => (
            <button
              key={i}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              Foto {i + 1}
            </button>
          ))}
        </div>
      )}
      <p className="hint">
        {concept.prediction?.render
          ? "Konsep visual Gemini perlu validasi penjahit."
          : "Visual sesudah memakai referensi katalog. Foto dan arahan tersimpan bersama konsep."}
      </p>
      <section className="summary">
        {concept.prediction && (
          <>
            <h3>Rekomendasi Gemini</h3>
            <p>{concept.prediction.analysis}</p>
          </>
        )}
        <h3>Ringkasan desain</h3>
        <p>{concept.finish}</p>
        <p>
          {template ? "Template" : "Kustom manual"} · {style} · {material}
        </p>
        {changes.length > 0 && <p>{changes.join(", ")}</p>}
        {note && <p>{note}</p>}
        <p className="hint">{item.detail}</p>
      </section>
      <div className="stack">
        {maker && (
          <Link
            className="action"
            href={route("maker", maker.id) + "&concept=" + id}
          >
            Lanjut ke {makerName(state.commerce, maker.id)}
          </Link>
        )}
        <Link
          className={maker ? "text-action" : "action"}
          href={route("makers") + "&concept=" + id}
        >
          Lihat penjahit lokal
        </Link>
        <Button
          variant="secondary"
          onClick={async () => {
            await update((s) => ({
              ...s,
              draft: {
                mode: concept.mode,
                finish: concept.finish,
                photos,
                style,
                material,
                changes,
                note,
                template,
              },
            }));
            router.push(route("studio") + (maker ? "&maker=" + maker.id : ""));
          }}
        >
          Ubah desain
        </Button>
      </div>
    </>
  );
}
