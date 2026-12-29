import { conceptInfo } from "@/domain/platform";
import Link from "next/link";
import { PrinterIcon } from "@phosphor-icons/react/dist/csr/Printer";
import { businessRules } from "@/config/business";

import type { Order } from "@/domain/commerce";
import { Heading, Art } from "../buyer/shared";
import { orderNumber } from "../commerce/common";
import { path, titleOf } from "./shared";

const shapes = {
  top: "M120 43 L92 52 47 103 75 127 99 103 99 194 221 194 221 103 245 127 273 103 228 52 200 43 182 40 Q160 69 138 40 Z",
  vest: "M117 43 L96 52 Q119 102 91 108 L91 194 229 194 229 108 Q201 102 224 52 L203 43 180 40 160 88 140 40 Z",
  bag: "M83 84 H237 V196 H83 Z M122 84 V63 C122 16 198 16 198 63 V84 H184 V62 C184 34 136 34 136 62 V84 Z",
  skirt: "M110 42 H210 L253 194 H67 Z",
};
function draft(o: Order) {
  const item = conceptInfo(o.concept);
  const size = o.measurements;
  const chest = size?.chest ?? 92;
  const short =
    o.concept.changes.includes("Potong pendek") ||
    ["kawung", "rajut"].includes(item.id);
  if (item.category === "Tas")
    return {
      kind: "bag" as const,
      width: 38,
      length: 34,
      values: { Tali: 54, Alas: 9 },
      sample: true,
    };
  if (item.category === "Rok")
    return {
      kind: "skirt" as const,
      width: Number(((size?.waist ?? 74) / 2).toFixed(1)),
      length: short ? 48 : 68,
      values: { "Lingkar pinggang": size?.waist ?? 74 },
      sample: !size,
    };
  const vest = item.category === "Rompi";
  return {
    kind: vest ? ("vest" as const) : ("top" as const),
    width: Number((chest / 2 + 4).toFixed(1)),
    length: short ? 48 : 62,
    values: {
      "Lingkar dada": chest,
      ...(!vest ? { "Panjang lengan": size?.sleeve ?? 56 } : {}),
    },
    sample: !size,
  };
}
export function Pattern({ order }: { order: Order }) {
  const { kind, width, length, values, sample } = draft(order);
  const dimensions = { "Lebar datar": width, Panjang: length, ...values };
  return (
    <>
      <figure className="p-pattern">
        <svg
          viewBox="0 0 320 236"
          role="img"
          aria-label={
            "Skema depan " +
            titleOf(order) +
            ", lebar " +
            width +
            " cm dan panjang " +
            length +
            " cm"
          }
        >
          <g
            stroke="currentColor"
            strokeWidth="1.6"
            fill="var(--color-mint)"
            strokeLinejoin="round"
          >
            <path d={shapes[kind]} fillRule="evenodd" />
            {kind === "top" && (
              <path
                d="M160 55 V194 M99 103 L93 54 M221 103 L227 54 M118 90 h25 v23 h-25z M177 90 h25 v23 h-25z"
                fill="var(--color-surface)"
              />
            )}
            {kind === "vest" && (
              <path d="M160 87 V194 M106 141h35v30h-35z M179 141h35v30h-35z" />
            )}
            {kind === "skirt" && (
              <path d="M107 58 H213 M133 58 L109 194 M187 58 L211 194" />
            )}
            {kind === "bag" && <path d="M84 97 H237 M136 120h48v42h-48z" />}
          </g>
          <g stroke="var(--color-secondary)" fill="none">
            <path d="M90 20H230 M90 16V24 M230 16V24 M287 42V194 M283 42H291 M283 194H291" />
            <path
              d="M60 182H267"
              strokeDasharray="5 4"
              stroke="var(--color-warning)"
              strokeWidth="2"
            />
          </g>
          <g
            textAnchor="middle"
            fontWeight="700"
            fontSize="12"
            fill="currentColor"
          >
            <text x="160" y="14">
              {width} cm
            </text>
            <text transform="translate(305 118) rotate(90)">{length} cm</text>
            <text x="160" y="219" fill="var(--color-warning)">
              - - - Acuan kelim
            </text>
          </g>
        </svg>
        <figcaption>Skema 2D ilustratif · Tidak berskala</figcaption>
      </figure>
      <dl className="p-size">
        {Object.entries(dimensions).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{Number(value.toFixed(1))} cm</dd>
          </div>
        ))}
      </dl>
      <p className="hint">
        {sample
          ? "Ukuran contoh. Verifikasi semua ukuran sebelum memotong."
          : "Ukuran tubuh dari Buyer. Dimensi pola adalah estimasi demo."}{" "}
        Toleransi demo ±{businessRules.measurementToleranceCm} cm.
      </p>
    </>
  );
}
export function TechPack({ order: o }: { order: Order }) {
  const review = o.events.filter(
    (e) => e.status === "inspection" || e.status === "revision",
  );
  const check = ["received", "revision"].includes(o.status);
  return (
    <article className="p-tech">
      <div className="p-meta">
        <small>{orderNumber(o)} · Simulasi AI</small>
        <button onClick={() => window.print()}>
          <PrinterIcon size={19} />
          Cetak / PDF
        </button>
      </div>
      <h2>{titleOf(o)}</h2>
      <Pattern order={o} />
      <Heading>Material & teknik</Heading>
      <div className="p-swatch">
        <Art
          id={
            o.concept.material === "Katun"
              ? "cotton"
              : o.concept.material.toLowerCase()
          }
        />
        <div>
          <strong>
            {o.concept.material} · {o.concept.style}
          </strong>
          <small>Referensi material tambahan</small>
        </div>
      </div>
      <p>{conceptInfo(o.concept)?.detail}</p>
      <p>
        {[
          ...o.concept.changes,
          o.concept.finish,
          o.concept.prediction?.analysis,
          o.concept.note,
          o.note,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {review.map((e) => (
        <blockquote key={e.at}>
          {e.status === "revision" ? "Revisi" : "Hasil pemeriksaan"} · {e.note}
        </blockquote>
      ))}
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
