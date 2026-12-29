import { business, day, ticketStatus, ticketLabels } from "./business.ts";
import { promotions } from "./administration.ts";
import {
  primaryMaker,
  primaryBuyer,
  closed,
  orderCode,
  labels,
  makerName,
  earnings,
  type Commerce,
  type Order,
} from "./commerce.ts";
import { customers, platform } from "./platform.ts";
import type { Buyer } from "./buyer.ts";
import { makers } from "../data/catalog.ts";
export const streams = {
  commission: "Komisi jahit",
  subscription: "Langganan AI",
  template: "Template",
  promotion: "Promosi",
};
export const kinds = {
  ...streams,
  payment: "Pembayaran",
  refund: "Pengembalian",
  payout: "Penarikan",
  release: "Upah cair",
};
export type Entry = {
  id: string;
  kind: keyof typeof kinds;
  amount: number;
  at: number;
  ref: string;
  label: string;
  entity: string;
};
export function ledger(c: Commerce) {
  const rows: Entry[] = [];
  for (const o of c.orders) {
    const row = {
      entity: "orders",
      ref: o.id,
      label: orderCode(o.id) + " · " + makerName(c, o.makerId),
    };
    rows.push({
      ...row,
      id: o.payment.id,
      kind: "payment",
      at: o.payment.at,
      amount: o.payment.amount,
    });
    if (o.refund)
      rows.push({
        ...row,
        id: "REF-" + o.id,
        kind: "refund",
        at: o.refund.at,
        amount: o.refund.amount,
      });
    if (o.settlement) {
      rows.push({
        ...row,
        id: "FEE-" + o.id,
        kind: "commission",
        at: o.settlement.at,
        amount: o.settlement.commission,
      });
      rows.push({
        ...row,
        id: "NET-" + o.id,
        kind: "release",
        at: o.settlement.at,
        amount: o.settlement.makerNet,
      });
    }
  }
  const p = platform(c);
  for (const s of p.sales)
    rows.push({
      id: s.id,
      kind: s.kind,
      amount: s.amount,
      at: s.at,
      entity: "buyers",
      ref: s.buyer,
      label:
        (s.buyer === primaryBuyer
          ? c.name
          : p.buyers.find((b) => b.id === s.buyer)!.name) +
        " · " +
        s.title,
    });
  for (const t of promotions(c))
    rows.push({
      id: t.id,
      kind: "promotion",
      at: t.at,
      amount: t.amount,
      entity: "promotions",
      ref: t.id,
      label: makerName(c, t.maker)!,
    });
  for (const t of business(c).charges)
    if (t.kind === "withdraw")
      rows.push({
        id: t.id,
        kind: "payout",
        at: t.at,
        amount: t.amount,
        entity: "makers",
        ref: primaryMaker,
        label: makerName(c, primaryMaker)!,
      });
  return rows.sort((a, b) => b.at - a.at);
}
export const sum = (rows: Entry[], kind?: Entry["kind"]) =>
  rows.reduce((n, r) => n + (!kind || r.kind === kind ? r.amount : 0), 0);
export const isRevenue = (e: Entry) => Object.hasOwn(streams, e.kind);
export function period(now: number, days: number) {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days + 1);
  return days ? date.getTime() : -Infinity;
}
export function makerTotals(c: Commerce, id: string) {
  const jobs = c.orders.filter((o) => o.makerId === id);
  const net = jobs.reduce((n, o) => n + (o.settlement?.makerNet ?? 0), 0);
  const held = jobs.reduce(
    (n, o) =>
      n + (!closed(o) && o.status !== "paid" ? earnings(o.quote).makerNet : 0),
    0,
  );
  return {
    jobs,
    net,
    held,
    available:
      net -
      (id === primaryMaker
        ? business(c).charges.reduce((n, t) => n + t.amount, 0)
        : 0),
  };
}
export function analytics(s: Buyer, now: number, days: number) {
  const c = s.commerce,
    start = period(now, days);
  const within = (t: number) => t >= start && t <= now;
  const orders = c.orders.filter((o) => within(o.payment.at));
  const active = c.orders.filter((o) => !closed(o));
  const completed = c.orders.filter(
    (o) => o.settlement && within(o.settlement.at),
  );
  const rows = ledger(c).filter((e) => within(e.at)),
    revenue = rows.filter(isRevenue);
  const gmv = sum(rows, "payment"),
    income = sum(revenue);
  const ratings = c.orders.flatMap((o) =>
    o.review && within(o.review.at) ? [o.review.stars] : [],
  );
  const escrow = active.reduce((n, o) => n + o.payment.amount, 0);
  const buyers = customers(s),
    activeBuyers = buyers.filter(
      (b) =>
        !b.paused &&
        c.orders.some(
          (o) => o.buyerId === b.id && o.events.some((e) => within(e.at)),
        ),
    );
  const top = makers
    .map((m) => ({
      id: m.id,
      name: makerName(c, m.id)!,
      orders: orders.filter((o) => o.makerId === m.id).length,
      net: completed.reduce(
        (n, o) => n + (o.makerId === m.id ? o.settlement!.makerNet : 0),
        0,
      ),
    }))
    .sort((a, b) => b.net - a.net);
  const count =
    days ||
    Math.max(
      1,
      1 +
        Math.round(
          (period(now, 1) -
            period(Math.min(now, ...rows.map((e) => e.at)), 1)) /
            day,
        ),
    );
  const steps = Math.min(count, days === 7 ? 7 : 12),
    first = period(now, count);
  const trend = Array.from({ length: steps }, (_, i) => {
    const at = first + Math.floor((i * count) / steps) * day;
    const end = first + Math.floor(((i + 1) * count) / steps) * day;
    const batch = rows.filter((e) => e.at >= at && e.at < end);
    return {
      at,
      end: end - 1,
      gmv: sum(batch, "payment"),
      income: sum(batch.filter(isRevenue)),
      orders: batch.filter((e) => e.kind === "payment").length,
      partners: sum(batch, "release"),
    };
  });
  return {
    orders,
    completed,
    active,
    rows,
    revenue,
    gmv,
    income,
    escrow,
    trend,
    top,
    buyers,
    activeBuyers,
    average: orders.length ? Math.round(gmv / orders.length) : 0,
    completion: orders.length
      ? orders.filter((o) => o.settlement).length / orders.length
      : 0,
    rating: ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : 0,
    within,
  };
}
export type Activity = {
  key: string;
  at: number;
  entity: string;
  ref: string;
  title: string;
};
export function activity(c: Commerce) {
  const p = platform(c);
  const events: Activity[] = c.orders.flatMap((o) =>
    o.events.map((e, i) => ({
      key: o.id + "-" + i,
      at: e.at,
      entity: "orders",
      ref: o.id,
      title: orderCode(o.id) + " · " + labels[e.status],
    })),
  );
  for (const o of c.orders) {
    for (const m of o.messages ?? [])
      events.push({
        key: m.id,
        at: m.at,
        entity: "orders",
        ref: o.id,
        title:
          orderCode(o.id) +
          " · " +
          (m.progress
            ? "Progres · " + labels[m.progress]
            : m.partner
              ? "Pesan mitra"
              : "Pesan Buyer"),
      });
    if (!o.review) continue;
    events.push({
      key: o.id + "-review",
      at: o.review.at,
      entity: "orders",
      ref: o.id,
      title: orderCode(o.id) + " · Ulasan " + o.review.stars + "/5",
    });
  }
  for (const t of c.tickets)
    events.push({
      key: t.id + ticketStatus(t),
      at: t.updates?.at(-1)?.at ?? t.at,
      entity: "quality",
      ref: t.id,
      title:
        "Tiket " +
        ticketLabels[ticketStatus(t)] +
        " · " +
        (t.orderId ? orderCode(t.orderId) : "Umum"),
    });
  for (const t of c.tickets)
    for (const r of t.responses ?? [])
      events.push({
        key: r.request + r.actor,
        at: r.at,
        entity: "quality",
        ref: t.id,
        title: "Informasi tambahan · " + r.actor,
      });
  for (const e of ledger(c))
    if (e.kind !== "payment")
      events.push({
        key: "tx-" + e.id,
        at: e.at,
        entity: "finance",
        ref: e.id,
        title: kinds[e.kind] + " · " + e.label,
      });
  for (const m of makers)
    if (p.curation[m.id] === "pending")
      events.push({
        key: "verify-" + m.id,
        at: p.created,
        entity: "makers",
        ref: m.id,
        title: "Kurasi · " + m.name,
      });
  for (const l of p.audit)
    events.push({
      key: l.id,
      at: l.at,
      entity: l.entity === "promotions" ? "makers" : l.entity,
      ref: l.ref,
      title: l.actor + " · " + l.action,
    });
  return events.sort((a, b) => b.at - a.at);
}
export function customerConcepts(s: Buyer, id: string) {
  return id === primaryBuyer
    ? s.history
    : s.commerce.orders.filter((o) => o.buyerId === id).map((o) => o.concept);
}
export function points(orders: Order[]) {
  return orders.reduce(
    (n, o) =>
      n +
      (o.settlement?.points ?? 0) -
      o.quote.pointsUsed +
      (o.refund?.points ?? 0),
    0,
  );
}
export function exportCSV(entries: Entry[]) {
  const field = (x: string | number) =>
    '"' +
    (/^[\s]*[=+@-]/.test(String(x)) ? "'" : "") +
    String(x).replaceAll('"', '""') +
    '"';
  return [
    ["ID", "Waktu", "Jenis", "Referensi", "Keterangan", "Nominal IDR"],
    ...entries.map((e) => [
      e.id,
      new Date(e.at).toISOString(),
      kinds[e.kind],
      e.ref,
      e.label,
      e.amount,
    ]),
  ]
    .map((row) => row.map(field).join(","))
    .join("\r\n");
}
