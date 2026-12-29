import { useRouter } from "next/navigation";
import { samples } from "@/data/catalog";
import { guide, sampleDraft, openExample, readySamples } from "@/data/studio";
import { visible } from "@/domain/platform";
import { Art, route, useMakerParam } from "./shared";
import { useBuyer } from "./state";
import type { Draft } from "@/domain/buyer";
export function Examples() {
  const { state, update } = useBuyer(),
    router = useRouter(),
    maker = useMakerParam();
  return (
    <details id="examples" className="rw-source rw-fold">
      <summary>Eksplorasi desain siap coba</summary>
      <p className="hint">Koleksi kurasi · Tanpa kredit atau panggilan AI</p>
      <div className="rw-rail">
        {readySamples.map((id) => {
          const item = visible(state).find(
            (t) => t.id === guide[id]!.ref && t.published && !t.price,
          );
          if (!item) return null;
          return (
            <button
              key={id}
              aria-label={"Buka contoh " + item.title}
              onClick={async () => {
                const next = await update((s) =>
                  openExample(s, id, Date.now()),
                );
                if (next.history.some((c) => c.id === "contoh-" + id))
                  router.push(route("result", "contoh-" + id) + maker);
              }}
            >
              <Art id={item.id} />
              <strong>{item.title}</strong>
              <small>{item.category} · Lihat Tech-Pack</small>
            </button>
          );
        })}
      </div>
    </details>
  );
}
export function Samples({ clearError }: { clearError: () => void }) {
  const { state, update } = useBuyer();
  const { photos } = state.draft;
  function choose(ids: string[]) {
    clearError();
    void update((s) => {
      const old = s.draft;
      const list =
        ids.length > 1
          ? ids.map((id) => sampleDraft(id).photos[0]!)
          : old.photos.some((p) => p.source === ids[0])
            ? old.photos.filter((p) => p.source !== ids[0])
            : [...old.photos, sampleDraft(ids[0]!).photos[0]!];
      if (list.length > 4) return s;
      const initial =
        ids.length > 1 ||
        (!old.photos.length &&
          !old.template &&
          (!old.note || Object.values(guide).some((g) => g.note === old.note)));
      const base = initial ? sampleDraft(ids[0]!) : old;
      const draft: Draft = { ...base, photos: list };
      if (initial) {
        draft.template = null;
        draft.mode = "Template";
        if (ids.length > 1) {
          draft.note =
            "Gunakan badan jaket denim dan pindahkan motif kemeja batik ke panel bahu dan saku.";
          draft.finish = "Crop indigo · bahu batik soga";
        }
      }
      return { ...s, draft };
    });
  }
  return (
    <section className="rw-source" id="samples">
      <h3>Coba pakaian contoh</h3>
      <div className="rw-rail">
        {samples.map((sample) => {
          const active = photos.some((p) => p.source === sample.id);
          const g = guide[sample.id]!;
          return (
            <button
              key={sample.id}
              title={g.look}
              aria-label={sample.label}
              aria-pressed={active}
              disabled={!active && photos.length >= 4}
              onClick={() => choose([sample.id])}
            >
              <Art id={sample.id} />
              <strong>{sample.label}</strong>
            </button>
          );
        })}
      </div>
      {photos.length > 1 ? (
        <p className="hint">
          {photos.length} pakaian · Semua foto dipakai bersama
        </p>
      ) : (
        photos.map(
          (p) =>
            typeof p.source === "string" &&
            guide[p.source] && (
              <p key={p.source} className="hint">
                {guide[p.source]!.look} · {sampleDraft(p.source).style}
                <button
                  className="text-action"
                  onClick={() =>
                    void update((s) => {
                      const chosen = sampleDraft(String(p.source));
                      return {
                        ...s,
                        draft: {
                          ...chosen,
                          suggestion: Date.now(),
                          template: null,
                          mode: "Manual",
                          photos: s.draft.photos,
                        },
                      };
                    })
                  }
                >
                  Pakai saran
                </button>
              </p>
            ),
        )
      )}
      {photos.length === 0 && (
        <button
          className="rw-duo"
          onClick={() => choose(["jaket", "batik-shirt"])}
        >
          <Art id="jaket" />
          <Art id="batik-shirt" />
          <span>
            Gabungkan dua pakaian
            <small>Denim dan batik · Pakai saran baru</small>
          </span>
        </button>
      )}
    </section>
  );
}
export function Details() {
  const { state, update } = useBuyer(),
    draft = state.draft;
  const patch = (edit: Partial<Draft>) =>
    void update((s) => ({ ...s, draft: { ...s.draft, ...edit } }));
  const swatches: Record<string, string> = {
    Indigo: "#354e73",
    Sage: "#96ac8d",
    Soga: "#ae6236",
    Gading: "#eee4cc",
    Arang: "#413b3b",
  };
  return (
    <>
      <h3>Palet warna</h3>
      <div className="chips wrap">
        {Object.entries(swatches).map(([palette, background]) => (
          <button
            key={palette}
            aria-pressed={palette === draft.palette}
            onClick={() =>
              patch({ palette: draft.palette === palette ? "" : palette })
            }
          >
            <i className="rw-dot" style={{ background }} />
            {palette}
          </button>
        ))}
      </div>
      <details className="rw-fold">
        <summary>Siluet & bagian yang dipertahankan</summary>
        <div className="chips wrap">
          {["Crop", "Lurus", "Longgar", "Pas badan", "A-line"].map((cut) => (
            <button
              key={cut}
              aria-pressed={cut === draft.cut}
              onClick={() => patch({ cut: draft.cut === cut ? "" : cut })}
            >
              {cut}
            </button>
          ))}
        </div>
        <label className="note">
          Pertahankan
          <textarea
            rows={2}
            maxLength={100}
            defaultValue={draft.retain}
            onChange={(e) => patch({ retain: e.target.value })}
            placeholder="Kerah asli, saku, bordir…"
          />
        </label>
      </details>
    </>
  );
}
