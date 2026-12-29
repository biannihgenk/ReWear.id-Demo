import Link from "next/link";
import { useRef, useState } from "react";
import { conceptInfo } from "@/domain/platform";
import { brief, correct } from "@/domain/production";
import type { Concept } from "@/domain/buyer";
import type { Order, Measurements } from "@/domain/commerce";
import { PhotoView, Art } from "../buyer/shared";
import { dateLabel, orderNumber, useCommerce } from "../commerce/common";
import { path } from "./shared";
import { Flat } from "./flat";
import styles from "./tech.module.css";

async function download(root: HTMLElement, name: string) {
  const content = root.cloneNode(true) as HTMLElement;
  content.querySelectorAll("button,input,form").forEach((n) => n.remove());
  for (const img of content.querySelectorAll("img")) {
    const file = await (await fetch(img.src)).blob();
    img.src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject();
      reader.readAsDataURL(file);
    });
    img.removeAttribute("srcset");
    img.loading = "eager";
  }
  const html =
    '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ReWear.id · Tech-Pack</title><style>body{max-width:780px;margin:auto;padding:24px;font:16px/1.5 system-ui;color:#194f45}img,svg,figure{display:inline-block;width:29%;margin:1%;height:auto;vertical-align:top}figure svg{width:100%}dt,h3{font-weight:bold}dd{margin:0 0 12px}figure,dl div{break-inside:avoid}</style><body>' +
    content.outerHTML +
    "</body></html>";
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  link.download = "ReWear-" + name + ".html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
export function Pattern({ order }: { order: Order }) {
  return <Sheet c={order.concept} order={order} size={order.measurements} />;
}
export function Sheet({
  c,
  order: o,
  size,
  editable = false,
}: {
  c: Concept;
  order?: Order;
  size: Measurements | null;
  editable?: boolean;
}) {
  const { changeOrder, notify } = useCommerce();
  const ref = useRef<HTMLDivElement>(null);
  const list = o?.specs ?? [],
    latest = list.at(-1),
    b = brief(c, size, latest);
  const qc = [
    "Ukuran akhir sesuai persetujuan",
    b.qc!,
    "Kampuh rapi, benang bersih, finishing diperiksa",
  ];
  const event = o?.events.filter((e) => e.inspection).at(-1);
  const checked =
    (event?.inspection?.specVersion ?? 0) === list.length && event?.inspection;
  return (
    <section className={styles.pack}>
      <div ref={ref}>
        <small>
          ReWear.id · {o ? orderNumber(o) : "Brief desain"} · Desain v
          {c.edition ?? 1} · Spesifikasi v{list.length + 1}
        </small>
        <h2>{conceptInfo(c).title}</h2>
        <div className={styles.photos}>
          {c.photos.map((p, i) => (
            <PhotoView key={i} photo={p} />
          ))}
          <Art snapshot={c} id={c.design} alt="Konsep" />
        </div>
        <p>
          Asal →{" "}
          {c.prediction?.render
            ? "Konsep Gemini"
            : c.sketch
              ? "Sketsa konsep"
              : "Referensi katalog"}{" "}
          · {c.style} · {b.complexity}
        </p>
        {c.prediction && <p>{c.prediction.analysis}</p>}
        {c.prediction?.advice && <p>{c.prediction.advice.reason}</p>}
        <div className={styles.figures}>
          {["Depan", "Belakang", "Panel"].map((label, i) => (
            <figure key={label} className={i === 0 ? "p-pattern" : ""}>
              <Flat c={c} face={i + 1} width={b.width} length={b.length} />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
        <strong>Skema konseptual · Tidak berskala</strong>
        <p>
          Belum siap potong. Mitra wajib memeriksa ukuran, arah serat dan kampuh
          pada bahan asli.
        </p>
        <dl className={styles.dims}>
          {Object.entries(b.dimensions).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v} cm</dd>
            </div>
          ))}
        </dl>
        <p>
          {size && conceptInfo(c).category !== "Tas"
            ? "Ukuran tubuh Buyer."
            : "Ukuran contoh."}{" "}
          {latest
            ? "Lebar dan panjang dikoreksi mitra."
            : "Dimensi panel masih perkiraan."}
        </p>
        <dl>
          {Object.entries(b.details).map(
            ([k, v]) =>
              v && (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ),
          )}
        </dl>
        {o?.note && <p>{o.note}</p>}
        {!!list.length && (
          <>
            <h3>Riwayat spesifikasi</h3>
            <p>
              v1 · {brief(c, size).width} × {brief(c, size).length} cm · Acuan
              awal
            </p>
            {list.map((a, i) => (
              <p key={i}>
                v{i + 2} · {dateLabel(a.at)} · {a.width} × {a.length} cm ·{" "}
                {a.notes}
              </p>
            ))}
          </>
        )}
        <h3>Pre-Cutting Check</h3>
        <p>
          {checked ? "✓" : "□"} Serat · {checked ? "✓" : "□"} Sambungan ·{" "}
          {checked ? "✓" : "□"} Ukuran dan pola
        </p>
        {o?.events
          .filter(
            (e) => e.inspection || ["revision", "approved"].includes(e.status),
          )
          .map((e) => (
            <p key={e.at}>
              {dateLabel(e.at)} ·{" "}
              {e.inspection
                ? "Pemeriksaan v" + ((e.inspection.specVersion ?? 0) + 1)
                : e.status === "approved"
                  ? "Disetujui Buyer"
                  : "Revisi Buyer"}{" "}
              · {e.note}
            </p>
          ))}
        <h3>Kontrol mutu</h3>
        {qc.map((line) => (
          <label key={line}>
            {editable &&
            o &&
            ["sewing", "packing", "ready"].includes(o.status) ? (
              <input
                type="checkbox"
                checked={!!o.qc?.includes(line)}
                onChange={() =>
                  void changeOrder(o.id, (current) => {
                    if (current.status !== o.status) return current;
                    const items = current.qc ?? [];
                    return {
                      ...current,
                      qcAt: Date.now(),
                      qc: items.includes(line)
                        ? items.filter((t) => t !== line)
                        : [...items, line],
                    };
                  })
                }
              />
            ) : null}
            {o?.qc?.includes(line) ? "✓ " : "□ "}
            {line}
          </label>
        ))}
      </div>
      <div className="chips wrap">
        <button
          onClick={() =>
            void download(ref.current!, o?.id ?? c.id).catch(() =>
              notify("Unduhan gagal. Coba cetak ke PDF."),
            )
          }
        >
          Unduh Tech-Pack
        </button>
        <button onClick={() => window.print()}>Cetak / PDF</button>
      </div>
      {editable &&
        o &&
        ["accepted", "received", "revision"].includes(o.status) && (
          <Correction key={list.length} order={o} />
        )}
    </section>
  );
}
function Correction({ order: o }: { order: Order }) {
  const { changeOrder, notify } = useCommerce();
  const [pending, set] = useState(false);
  const last = o.specs?.at(-1),
    b = brief(o.concept, o.measurements, last);
  return (
    <details className="rw-fold">
      <summary>Koreksi spesifikasi</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            at = Date.now();
          set(true);
          try {
            const next = await changeOrder(o.id, (current) =>
              current.events.length !== o.events.length
                ? current
                : correct(current, o.specs?.length ?? 0, {
                    width: Number(data.get("width")),
                    length: Number(data.get("length")),
                    notes: String(data.get("notes")).trim(),
                    at,
                  }),
            );
            notify(
              next.orders.find((x) => x.id === o.id)?.specs?.at(-1)?.at === at
                ? "Koreksi disimpan. Kirim melalui pemeriksaan kain."
                : "Periksa ukuran dan status pesanan.",
            );
          } finally {
            set(false);
          }
        }}
      >
        <label>
          Lebar datar (cm)
          <input
            name="width"
            type="number"
            required
            step=".5"
            min={10}
            max={220}
            defaultValue={b.width}
          />
        </label>
        <label>
          Panjang (cm)
          <input
            name="length"
            type="number"
            required
            step=".5"
            min={10}
            max={220}
            defaultValue={b.length}
          />
        </label>
        <label>
          Koreksi bahan, potong atau teknik
          <textarea
            name="notes"
            maxLength={500}
            required
            defaultValue={last?.notes}
          />
        </label>
        <button className="action" disabled={pending}>
          Simpan versi baru
        </button>
      </form>
    </details>
  );
}
export function TechPack({ order: o }: { order: Order }) {
  const check = ["received", "revision"].includes(o.status);
  return (
    <article className="p-tech">
      <Sheet c={o.concept} order={o} size={o.measurements} editable />
      <div className="purchase">
        <Link className="action" href={path(check ? "check" : "order", o.id)}>
          {check
            ? "Lanjut ke pemeriksaan kain"
            : o.status === "accepted"
              ? "Catat penerimaan kain"
              : "Kembali ke pesanan"}
        </Link>
      </div>
    </article>
  );
}
