import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { conceptInfo } from "@/domain/platform";
import { available, makerName, primaryMaker } from "@/domain/commerce";
import { guide } from "@/data/studio";
import { makerById } from "@/data/catalog";
import type { Concept } from "@/domain/buyer";
import { brief } from "@/domain/production";
import { Sheet } from "../partner/tech";
import { Art, PhotoView, Save, Empty, route } from "./shared";
import { useBuyer } from "./state";
import { newId } from "@/domain/id";
function Compare({ c }: { c: Concept }) {
  const [index, pick] = useState(0),
    [split, move] = useState(50),
    [zoom, select] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const before = <PhotoView photo={c.photos[index]!} />;
  const after = <Art snapshot={c} id={c.design} alt={conceptInfo(c).title} />;
  return (
    <>
      <div className="rw-compare compare">
        <div>{after}</div>
        <div style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}>
          {before}
        </div>
        <i style={{ left: split + "%" }} />
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          aria-label="Bandingkan foto dan konsep"
          onChange={(e) => move(+e.target.value)}
        />
      </div>
      <div className="rw-sides">
        {[
          "Foto asal",
          c.prediction?.render
            ? "Sesudah · Gemini"
            : c.sketch
              ? "Sketsa konseptual"
              : "Referensi katalog",
        ].map((label, i) => (
          <button
            key={label}
            onClick={() => {
              select(!!i);
              ref.current?.showModal();
            }}
          >
            {label} ↗
          </button>
        ))}
      </div>
      <dialog ref={ref} className="rw-dialog">
        {zoom ? after : before}
        <button className="action" onClick={() => ref.current?.close()}>
          Tutup
        </button>
      </dialog>
      {c.photos.length > 1 && (
        <div className="chips">
          {c.photos.map((_, i) => (
            <button key={i} aria-pressed={index === i} onClick={() => pick(i)}>
              Foto {i + 1}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
export function Result({ id }: { id: string }) {
  const { state, update } = useBuyer(),
    router = useRouter(),
    params = useSearchParams();
  const maker = makerById(params.get("maker") ?? "");
  const c = state.history.find((x) => x.id === id);
  if (!c)
    return (
      <Empty href={route("studio")} label="Ke Studio AI">
        Konsep ini tidak ditemukan.
      </Empty>
    );
  const item = conceptInfo(c),
    ai = c.prediction?.advice,
    b = brief(c, state.commerce.measurements);
  const versions = state.history.filter(
    (v) => (v.family ?? v.id) === (c.family ?? c.id),
  );
  async function edit(concept: Concept, regenerate = false) {
    const {
      photos,
      style,
      material,
      note,
      mode,
      template,
      changes,
      palette,
      cut,
      retain,
      target,
      finish,
    } = concept;
    await update((s) => ({
      ...s,
      draft: {
        photos,
        style,
        material,
        note,
        mode,
        template,
        changes,
        palette,
        cut,
        retain,
        target,
        finish,
        parent: id,
      },
    }));
    router.push(
      route("studio") +
        (maker ? "&maker=" + maker.id : "") +
        (regenerate ? "&again=1" : ""),
    );
  }
  const link = route("maker", maker?.id ?? primaryMaker) + "&concept=" + id;
  const active = available(state.commerce, maker?.id ?? primaryMaker);
  return (
    <article className="rw-report">
      <small className="micro">
        {c.example
          ? "Contoh siap coba"
          : c.prediction
            ? "Analisis Gemini"
            : "Konsep lokal"}{" "}
        · {item.category} · {c.style} · v{c.edition ?? 1}
      </small>
      <div className="section-head">
        <h2>{item.title}</h2>
        <Save id={id} title={item.title} />
      </div>
      <Compare key={id} c={c} />
      <p className="hint">
        {c.example ? "Desain kurasi, tanpa kredit AI. " : null}
        {c.prediction?.render
          ? "Visual Gemini perlu validasi mitra."
          : c.sketch
            ? "Ilustrasi konsep, tidak berskala."
            : "Gambar katalog sebagai inspirasi. Foto asli tidak diubah."}
      </p>
      <section className="rw-story">
        <small>
          {c.prediction ? "Rekomendasi Gemini" : "Ringkasan desain"}
        </small>
        <h3>{ai?.design ?? item.detail}</h3>
        <p>
          {ai?.reason ??
            (c.example ? guide[c.example]?.reason : c.prediction?.analysis)}
        </p>
        {ai && <p>{ai.garment}</p>}
      </section>
      <details className="rw-fold" open>
        <summary>Transformasi & bahan · {b.complexity}</summary>
        <p>
          {[c.palette, c.cut, c.finish, ...c.changes]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {c.note && <p>{c.note}</p>}
        <p>{b.details["Bahan asal & pemetaan"]}</p>
        <p>Tambahan · {b.details.Tambahan}</p>
        {ai && (
          <>
            <p>{ai.modifications}</p>
            <p>{ai.technique}</p>
            <p>{ai.check}</p>
            <button
              className="text-action"
              onClick={() =>
                void edit({ ...c, note: ai.alternative.slice(0, 400) }, true)
              }
            >
              Coba alternatif · {ai.alternative}
            </button>
          </>
        )}
      </details>
      <details className="rw-fold">
        <summary>Digital Tech-Pack & unduhan</summary>
        <Sheet c={c} size={state.commerce.measurements} />
      </details>
      <div className="chips wrap">
        <button onClick={() => void edit(c)}>Ubah desain</button>
        <button onClick={() => void edit(c, true)}>Buat versi baru</button>
        <button
          onClick={async () => {
            const key = newId();
            await update((s) => ({
              ...s,
              history: [
                {
                  ...c,
                  id: key,
                  created: Date.now(),
                  family: c.family ?? id,
                  edition:
                    s.history.filter(
                      (v) => (v.family ?? v.id) === (c.family ?? id),
                    ).length + 1,
                },
                ...s.history,
              ],
            }));
            router.push(route("result", key));
          }}
        >
          Duplikat
        </button>
      </div>
      {versions.length > 1 && (
        <details className="rw-fold">
          <summary>Bandingkan versi ({versions.length})</summary>
          {versions.map((v) => (
            <Link
              key={v.id}
              className="resume"
              aria-current={v.id === id}
              href={route("result", v.id)}
            >
              <Art snapshot={v} id={v.design} />
              <span>
                v{v.edition ?? 1} · {conceptInfo(v).title}
                <strong>{v.note || v.finish || v.style}</strong>
                {v.id === id ? "Dipilih" : "Pilih versi"}
              </span>
            </Link>
          ))}
        </details>
      )}
      <h3>Wujudkan desainmu</h3>
      {active && (
        <Link className="resume" href={link}>
          <Art id={maker?.id ?? primaryMaker} />
          <span>
            Profil mitra
            <strong>
              {makerName(state.commerce, maker?.id ?? primaryMaker)}
            </strong>
            {maker?.skill ?? "Mitra demo · konsultasi dan produksi"}
          </span>
        </Link>
      )}
      {available(state.commerce, primaryMaker) && (
        <Link className="text-action" href={route("consult", id)}>
          Konsultasikan dengan {makerName(state.commerce, primaryMaker)}
        </Link>
      )}
      <div className="stack">
        {active && (
          <Link className="action" href={link}>
            {maker
              ? "Lanjut ke " + makerName(state.commerce, maker.id)
              : "Lanjutkan pemesanan"}
          </Link>
        )}
        <Link className="text-action" href={route("makers") + "&concept=" + id}>
          Lihat penjahit lokal
        </Link>
      </div>
    </article>
  );
}
