import { newId } from "@/domain/id";
import Link from "next/link";
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import { useBuyer } from "../buyer/state";
import { platform } from "@/domain/platform";
import { administer, type Command } from "@/domain/administration";
import { exportCSV, type Entry } from "@/domain/analytics";

import { makerName } from "@/domain/commerce";
import { PhotoView, Art } from "../buyer/shared";
import {
  CalendarBlank,
  DownloadSimple,
  MagnifyingGlass,
  ArrowLeft,
  CaretRight,
} from "./icons";

export const path = (view: string, id = "", params = "") =>
  "/admin?view=" + view + (id ? "&id=" + encodeURIComponent(id) : "") + params;
export const date = (n: number) =>
  new Date(n).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const stamp = (n: number) =>
  date(n) +
  " · " +
  new Date(n).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
export const ClockContext = createContext(0);
export function useAdmin() {
  const { state: s, update, notify } = useBuyer(),
    c = s.commerce,
    p = platform(c);
  const params = useSearchParams(),
    id = params.get("id") ?? "",
    now = useContext(ClockContext);
  async function run(cmd: Command, ref: string, reason: string) {
    const key = newId(),
      at = Date.now();
    const result = await update((old) =>
      administer(old, cmd, ref, reason, key, at, p.audit.length),
    );
    const ok = platform(result.commerce).audit.some((l) => l.id === key);
    notify(
      ok
        ? "Perubahan tercatat"
        : "Periksa data atau muat ulang sebelum mencoba lagi.",
    );
    return ok;
  }
  return { s, c, p, id, now, params, run, update, notify };
}
export function Period({
  days,
  set,
}: {
  days: number;
  set: (d: number) => void;
}) {
  return (
    <label className="adm-period">
      <CalendarBlank />
      <select
        aria-label="Periode"
        value={days}
        onChange={(e) => set(Number(e.target.value))}
      >
        {[7, 30, 90, 0].map((n) => (
          <option key={n} value={n}>
            {n ? n + " hari terakhir" : "Semua waktu"}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Export({ rows }: { rows: Entry[] }) {
  return (
    <button
      className="solid"
      disabled={!rows.length}
      onClick={() => {
        const a = document.createElement("a");
        const url = URL.createObjectURL(
          new Blob(["\ufeff", exportCSV(rows)], {
            type: "text/csv;charset=utf-8",
          }),
        );
        a.href = url;
        a.download = "ReWear-transaksi.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}
    >
      <DownloadSimple />
      Ekspor CSV
    </button>
  );
}
export function Panel({
  title,
  children,
  to,
  tools,
  extra = "",
}: {
  title: string;
  children: ReactNode;
  to?: string;
  tools?: ReactNode;
  extra?: string;
}) {
  return (
    <section className={"adm-panel " + extra}>
      <div className="adm-line">
        <h2>{title}</h2>
        {to ? (
          <Link className="more" href={to}>
            Lihat semua <CaretRight />
          </Link>
        ) : (
          tools
        )}
      </div>
      {children}
    </section>
  );
}
export function Empty({
  text = "Belum ada data untuk pilihan ini.",
}: {
  text?: string;
}) {
  return <p className="adm-empty">{text}</p>;
}
export function Back({ view }: { view: string }) {
  return (
    <Link className="more" href={path(view)}>
      <ArrowLeft />
      Kembali ke daftar
    </Link>
  );
}
export function Filters({
  value,
  set,
  children,
  placeholder = "Cari…",
}: {
  value: string;
  set: (v: string) => void;
  children?: ReactNode;
  placeholder?: string;
}) {
  return (
    <div className="adm-filters">
      <label className="adm-query">
        <MagnifyingGlass />
        <input
          type="search"
          aria-label={placeholder}
          value={value}
          onChange={(e) => set(e.target.value)}
          placeholder={placeholder}
        />
      </label>
      {children}
    </div>
  );
}
export function Select({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: Record<string, string>;
  value: string;
  set: (v: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {Object.entries(options).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}
export function DataTable({
  heads,
  children,
  count,
}: {
  heads: string[];
  children: ReactNode;
  count: number;
}) {
  if (!count) return <Empty />;
  return (
    <div
      className="adm-scroll"
      tabIndex={0}
      role="region"
      aria-label={"Tabel " + heads.join(", ")}
      data-table={heads[0]}
    >
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Facts({ items }: { items: Record<string, ReactNode> }) {
  return (
    <dl className="adm-facts">
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Maker({ id }: { id: string }) {
  const { c } = useAdmin();
  return (
    <Link className="adm-name" href={path("makers", id)}>
      {id === "perca" && c.business ? (
        <PhotoView photo={{ ...c.business.profile.portrait, name: "" }} />
      ) : (
        <Art id={id} />
      )}{" "}
      {makerName(c, id)}
    </Link>
  );
}

export function Action({
  label,
  cmd,
  entity,
  children,
  reason = true,
  disabled = false,
  onDone,
  primary = false,
}: {
  label: string;
  cmd: Command;
  entity: string;
  children?: ReactNode;
  reason?: boolean;
  disabled?: boolean;
  onDone?: () => void;
  primary?: boolean;
}) {
  const { run } = useAdmin();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, set] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        className={primary ? "solid" : "outline"}
        onClick={() => {
          fail(false);
          dialog.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog ref={dialog} aria-label={label}>
        <h2>{label}</h2>
        {children}
        {reason ? (
          <label>
            Alasan atau catatan
            <textarea
              rows={3}
              maxLength={400}
              value={text}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        ) : (
          <p>Perubahan berlaku di semua peran dan tercatat dalam audit demo.</p>
        )}
        {error && (
          <p role="alert">
            Data berubah atau nilai tidak valid. Periksa kembali.
          </p>
        )}
        <div className="adm-actions">
          <button
            type="button"
            className="outline"
            onClick={() => dialog.current?.close()}
          >
            Batal
          </button>
          <button
            type="button"
            className="solid"
            disabled={busy || (reason && !text.trim())}
            onClick={async () => {
              wait(true);
              const ok = await run(cmd, entity, reason ? text : label);
              wait(false);
              fail(!ok);
              if (ok) {
                set("");
                dialog.current?.close();
                onDone?.();
              }
            }}
          >
            Konfirmasi
          </button>
        </div>
      </dialog>
    </>
  );
}
export function History({ id }: { id: string }) {
  const { p } = useAdmin();
  const entries = p.audit.filter((l) => l.ref === id);
  return (
    <Panel title="Catatan & audit">
      {entries.map((l) => (
        <article key={l.id}>
          <strong>{l.action}</strong>
          <p>{l.reason}</p>
          <small>
            {stamp(l.at)} · {l.actor}
          </small>
        </article>
      ))}
      {!entries.length && <Empty text="Belum ada tindakan Admin." />}
    </Panel>
  );
}
