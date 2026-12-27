import { useId, useState } from "react";
import Link from "next/link";
import { rupiah } from "@/data/catalog";
import { analytics, streams, sum } from "@/domain/analytics";
import { date, Panel, path } from "./shared";
import { ShoppingBag, Receipt, Coins, Wallet, ArrowUpRight } from "./icons";
type Data = ReturnType<typeof analytics>;
const series = {
  gmv: "GMV",
  income: "Pendapatan",
  orders: "Pesanan",
  partners: "Upah mitra",
};
type Metric = keyof typeof series;
const palette = ["#21675a", "#61b4a1", "#efb341", "#8498c2"];
function points(
  values: number[],
  width: number,
  height: number,
  max = Math.max(...values, 1),
) {
  return values.map(
    (v, i) =>
      [
        (width * i) / Math.max(1, values.length - 1),
        height - (height * v) / max,
      ] as const,
  );
}
export function Kpis({ data: d, days }: { data: Data; days: number }) {
  const items = [
    ["Nilai transaksi", "gmv", d.gmv, Wallet, "payment"],
    ["Pendapatan platform", "income", d.income, Coins, "revenue"],
    ["Total pesanan", "orders", d.orders.length, ShoppingBag, ""],
    ["Upah mitra", "partners", sum(d.rows, "release"), Receipt, "release"],
  ] as const;
  return (
    <div className="adm-kpis">
      {items.map(([label, key, n, Icon, kind], i) => {
        const values = d.trend.map((t) => t[key]);
        return (
          <Link
            key={key}
            href={path(
              kind ? "finance" : "orders",
              "",
              "&days=" + days + "&kind=" + kind,
            )}
          >
            <span>
              <i>
                <Icon weight="duotone" />
              </i>
              {label}
              {key === "gmv" ? " (GMV)" : ""}
              <ArrowUpRight />
            </span>
            <strong>{kind ? rupiah(n) : n}</strong>
            <div>
              <small>
                {
                  [
                    d.orders.length + " pembayaran",
                    d.revenue.filter((r) => r.amount).length + " transaksi",
                    d.orders.filter((o) => o.settlement).length + " selesai",
                    d.completed.length + " pencairan",
                  ][i]
                }
              </small>
              <svg viewBox="0 0 84 25" aria-hidden>
                <polyline
                  fill="none"
                  stroke={["#288773", "#d7951d", "#288773", "#6480b1"][i]}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  points={points(values, 84, 22)
                    .map((p) => p.join(","))
                    .join(" ")}
                />
              </svg>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
function short(n: number) {
  return n >= 1e6 ? n / 1e6 + " jt" : n >= 1000 ? n / 1000 + " rb" : n;
}
export function Trend({ data, report }: { data: Data; report: boolean }) {
  const [metric, set] = useState<Metric>(report ? "income" : "gmv"),
    [focus, hover] = useState<number | null>(null);
  const id = useId(),
    rows = data.trend,
    values = rows.map((r) => r[metric]),
    peak = Math.max(1, ...values);
  const unit = peak < 10 ? 1 : 10 ** (Math.floor(Math.log10(peak)) - 1),
    max = 4 * Math.ceil(peak / 4 / unit) * unit;
  const coords = points(values, 600, 180, max),
    shown =
      focus !== null && rows[focus]
        ? focus
        : values.lastIndexOf(Math.max(...values));
  const value = (v: number) => (metric === "orders" ? v.toString() : rupiah(v));
  const label = (i: number) => {
    const t = rows[i]!;
    return (
      date(t.at).slice(0, 6) +
      (date(t.end) === date(t.at) ? "" : " – " + date(t.end).slice(0, 6))
    );
  };
  return (
    <Panel
      title={report ? "Tren pendapatan" : "Tren transaksi"}
      tools={
        <select
          aria-label="Jenis tren"
          value={metric}
          onChange={(e) => set(e.target.value as Metric)}
        >
          {Object.entries(series).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      }
    >
      <div className="adm-key">
        <i /> {series[metric]} <strong>{value(values[shown]!)}</strong> ·{" "}
        {label(shown)}
      </div>
      <div className="adm-plot">
        {[4, 3, 2, 1, 0].map((i) => (
          <div key={i} style={{ top: 100 - 25 * i + "%" }}>
            <small>{short((i * max) / 4)}</small>
          </div>
        ))}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          role="img"
          aria-label={series[metric] + " per periode"}
        >
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="#4da88e" stopOpacity=".32" />
              <stop offset="1" stopColor="#4da88e" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <polygon
            fill={"url(#" + id + ")"}
            points={
              "0,180 " + coords.map((p) => p.join(",")).join(" ") + " 600,180"
            }
          />
          <polyline
            fill="none"
            stroke="#237663"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            points={coords.map((p) => p.join(",")).join(" ")}
          />
        </svg>
        {coords.map(([x, y], i) => (
          <span
            key={i}
            tabIndex={0}
            role="img"
            aria-label={label(i) + " " + value(values[i]!)}
            onMouseEnter={() => hover(i)}
            onFocus={() => hover(i)}
            onClick={() => hover(i)}
            style={{
              left: x / 6 + "%",
              width: 100 / Math.max(1, rows.length - 1) + "%",
            }}
            data-active={shown === i}
          >
            <i style={{ top: y / 1.8 + "%" }} />
            {(i % Math.ceil(rows.length / 5) === 0 ||
              i === rows.length - 1) && (
              <small>{date(rows[i]!.at).slice(0, 6)}</small>
            )}
          </span>
        ))}
      </div>
    </Panel>
  );
}
export function Split({ data, days }: { data: Data; days: number }) {
  const totals = Object.entries(streams).map(([key, label]) => ({
    key,
    label,
    value: sum(data.revenue.filter((e) => e.kind === key)),
  }));
  return (
    <Panel title="Sumber pendapatan" extra="adm-split">
      <div className="adm-donut">
        <svg viewBox="0 0 120 120" aria-label="Komposisi pendapatan" role="img">
          <circle
            cx="60"
            cy="60"
            r="51"
            fill="none"
            stroke="#f1f4f0"
            strokeWidth="15"
          />
          {totals.map(
            ({ value, key }, i) =>
              value > 0 && (
                <circle
                  key={key}
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  stroke={palette[i]}
                  strokeWidth="15"
                  pathLength="100"
                  strokeDasharray={
                    Math.max(0.1, (100 * value) / data.income - 0.65) + " 100"
                  }
                  strokeDashoffset={
                    (-100 *
                      totals.slice(0, i).reduce((n, t) => n + t.value, 0)) /
                    data.income
                  }
                  transform="rotate(-90 60 60)"
                />
              ),
          )}
        </svg>
        <div>
          <small>Total</small>
          <strong>{rupiah(data.income)}</strong>
        </div>
      </div>
      {totals.map(({ key, value, label }, i) => (
        <Link
          key={key}
          href={path("finance", "", "&days=" + days + "&kind=" + key)}
        >
          <i style={{ background: palette[i] }} />
          {label}
          <small>{Math.round((100 * value) / (data.income || 1))}%</small>
          <strong>{rupiah(value)}</strong>
        </Link>
      ))}
    </Panel>
  );
}
export function Bars({ counts }: { counts: Record<string, number> }) {
  return (
    <div className="adm-bars">
      {Object.entries(counts).map(([label, v]) => (
        <div key={label}>
          {label}
          <span>
            <i
              style={{
                width: (100 * v) / Math.max(1, ...Object.values(counts)) + "%",
              }}
            />
          </span>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
