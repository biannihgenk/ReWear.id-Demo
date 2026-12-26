import { notFound } from "next/navigation";
import { TShirtIcon } from "@phosphor-icons/react/dist/ssr/TShirt";
import { SampleForm } from "./sample-form";

export const metadata = { title: "ReWear Design System" };
const palette = {
  Forest: "bg-forest",
  Teal: "bg-teal",
  Mint: "bg-mint",
  Sand: "bg-sand",
  Gold: "bg-gold",
};
export default function Preview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <article className="mx-auto grid max-w-xl gap-8">
      <div className="grid gap-3">
        <p className="text-caption font-label uppercase tracking-label text-primary">
          Pratinjau internal
        </p>
        <h1>ReWear Design System</h1>
        <p className="text-muted">Manrope Variable · Skala dasar 4 px</p>
      </div>
      <section className="grid gap-4">
        <h2>Warna dan makna</h2>
        <ul className="grid grid-cols-5 gap-2 text-center text-caption">
          {Object.entries(palette).map(([name, bg]) => (
            <li key={name}>
              <span
                className={`mb-2 block h-16 rounded-control border border-line ${bg}`}
              />
              {name}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-4 font-label">
          <span className="text-success">Berhasil</span>
          <span className="text-warning">Perhatian</span>
          <span className="text-error">Gagal</span>
          <span className="text-info">Informasi</span>
        </div>
      </section>
      <section className="grid gap-4">
        <h2>Ikon Phosphor</h2>
        <div className="flex flex-wrap gap-4">
          {(["light", "regular", "bold", "fill", "duotone"] as const).map(
            (weight) => (
              <div
                className="grid justify-items-center gap-2 text-caption"
                key={weight}
              >
                <TShirtIcon weight={weight} size="var(--icon-md)" aria-hidden />
                {weight}
              </div>
            ),
          )}
        </div>
      </section>
      <section className="grid gap-4 rounded-panel bg-surface p-5 shadow-panel">
        <h2>Formulir</h2>
        <SampleForm />
        <h3>Jarak</h3>
        <div className="flex items-end gap-4 text-caption">
          {[4, 8, 12, 16, 24, 32].map((size) => (
            <span className="grid justify-items-center gap-1" key={size}>
              <span className="block w-6 bg-teal" style={{ height: size }} />
              {size}
            </span>
          ))}
        </div>
      </section>
    </article>
  );
}
