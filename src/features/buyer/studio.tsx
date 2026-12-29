import { newId } from "@/domain/id";
import { Details } from "./sources";
import { categories } from "@/domain/recommendation";
export { Result } from "./result";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { fingerprint, predict } from "./gemini";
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
import { Art, Heading, route, useMakerParam } from "./shared";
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
      <Details />
      <h3>Perubahan jahitan</h3>
      <div className="chips">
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
  const again = useSearchParams().has("again");
  const [engine, setEngine] = useState(again ? "analysis" : "local");
  const [confirmed, confirm] = useState("");
  const uploads = draft.photos.some((p) => p.source instanceof Blob);
  const signature = draft.photos.map((p) => p.key ?? p.name).join("|");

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
  const reference = automatic ? undefined : template;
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
      if (
        engine === "local" &&
        uploads &&
        (!confirmed || confirmed !== signature)
      )
        throw Error("Konfirmasi bahwa setiap foto memperlihatkan pakaian.");
      if (
        engine === "local" &&
        uploads &&
        !selected &&
        !draft.target &&
        !draft.changes.includes("Buat tas") &&
        !draft.changes.includes("Buat rok")
      )
        throw Error("Pilih jenis hasil atau gunakan Analisis Gemini.");
      const key = await fingerprint(draft, engine);
      const existing = latest.history.find((c) => c.fingerprint === key);
      if (existing && !again) {
        router.push(
          route("result", existing.id) + (maker ? "&maker=" + maker.id : ""),
        );
        return;
      }
      const item = selected ?? manualMatch(draft, visible(latest));
      if (!hasAccess(latest, item))
        throw Error("Pilih template yang tersedia di katalog.");
      const prediction =
        engine === "local"
          ? undefined
          : await predict(
              id,
              draft,
              selected?.title ??
                "Pilih transformasi sesuai pakaian dan preferensi",
              engine === "image",
              code.current?.value ?? "",
            );
      const created = Date.now();
      const next = await update((s) => {
        if (!again && s.history.some((c) => c.fingerprint === key)) return s;
        if (s.commerce.platform?.created !== latest.commerce.platform?.created)
          return s;
        const result = generate({ ...s, draft }, id, created, prediction);
        return {
          ...result,
          history: result.history.map((c) =>
            c.id === id ? { ...c, fingerprint: key } : c,
          ),
          draft: s.draft,
        };
      });
      const saved = next.history.find(
        (c) => c.id === id || (!again && c.fingerprint === key),
      );
      if (!saved) throw Error("Periksa akses template dan saldo kreditmu.");
      router.push(
        route("result", saved.id) + (maker ? "&maker=" + maker.id : ""),
      );
    } catch (e) {
      fail(e instanceof Error ? e.message : "Konsep belum tersimpan.");
      lock.current = false;
      setLoading(false);
    }
  }
  return (
    <div className="studio">
      {again && (
        <p className="hint">
          Versi baru · Ubah preferensi atau buat ulang dengan satu kredit.
        </p>
      )}
      {maker && (
        <p className="points-strip">
          Desain untuk {makerName(state.commerce, maker.id)}
        </p>
      )}
      <fieldset disabled={busy || loading}>
        <Heading>01 · Pakaianmu</Heading>
        <Upload busy={busy} onBusy={setBusy} />
        <Heading
          to={route("discover") + (maker ? "&maker=" + maker.id : "")}
          label="Katalog"
        >
          02 · Arah desain
        </Heading>
        <div className="rw-method">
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
              Semua foto terpilih dan arahan desain dikirim ke Google. Gunakan
              foto pakaian tanpa wajah dan data pribadi.
            </p>
          )}
          {engine === "image" && (
            <label className="note">
              Kode akses gambar berbayar
              <input type="password" ref={code} autoComplete="off" />
            </label>
          )}
        </div>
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
        {automatic && (
          <>
            <h3>Jenis hasil</h3>
            <div className="chips">
              {categories.map((target) => (
                <button
                  key={target}
                  aria-pressed={draft.target === target}
                  onClick={() =>
                    void update((s) => ({
                      ...s,
                      draft: {
                        ...s.draft,
                        target: s.draft.target === target ? undefined : target,
                      },
                    }))
                  }
                >
                  {target}
                </button>
              ))}
            </div>
          </>
        )}
        <Preferences key={signature + "-" + draft.suggestion} />
        {engine === "local" && uploads && (
          <label className="checkline">
            <input
              type="checkbox"
              checked={confirmed === signature}
              onChange={(e) => confirm(e.target.checked ? signature : "")}
            />
            Saya memastikan semua foto berisi pakaian. Mode lokal tidak
            memeriksa isi foto.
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
            ? "Gemini menganalisis pakaian dan menyusun brief. Visual berupa sketsa atau referensi katalog."
            : "Simulasi lokal dengan referensi katalog. Foto tetap di browser."}
      </p>
      <div className="studio-action" data-ready={ready} aria-live="polite">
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
