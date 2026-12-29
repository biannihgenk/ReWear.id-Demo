import {
  primaryMaker,
  primaryBuyer,
  labels,
  notifications,
  type Commerce,
} from "./commerce.ts";
import { business, ticketLabels } from "./business.ts";
type Notice = {
  key: string;
  at: number;
  title: string;
  image: string;
  orderId: string;
  chat?: boolean;
  consult?: string;
  ticket?: string;
  transaction?: string;
  review?: boolean;
};
export function notices(c: Commerce, partner = false) {
  const entries: Notice[] = partner
    ? []
    : notifications(c).map((e) => ({
        key: e.key,
        at: e.at,
        title: labels[e.status],
        image: e.design,
        orderId: e.orderId,
      }));
  for (const t of c.consults ?? [])
    for (const m of t.messages)
      if (m.partner !== partner)
        entries.push({
          key: m.id,
          at: m.at,
          title: "Konsultasi · " + m.text.slice(0, 45),
          image: t.concept.design,
          consult: t.concept.id,
          orderId: "",
        });
  for (const o of c.orders) {
    if (partner ? o.makerId !== primaryMaker : o.buyerId !== primaryBuyer)
      continue;
    const base = { image: o.concept.design, orderId: o.id };
    for (const m of o.messages ?? [])
      if (m.partner !== partner)
        entries.push({
          ...base,
          key: m.id,
          at: m.at,
          chat: true,
          title:
            (m.progress ? labels[m.progress] + " · " : "Pesan baru · ") +
            (m.photo ? "Foto · " : "") +
            m.text.slice(0, 45),
        });
    if (partner) {
      o.events.forEach((e, i) => {
        if (e.actor === "buyer")
          entries.push({
            ...base,
            key: o.id + "-" + i,
            at: e.at,
            title: e.status === "paid" ? "Pesanan baru" : labels[e.status],
          });
      });
      if (o.review)
        entries.push({
          ...base,
          key: o.id + "-review",
          at: o.review.at,
          title: "Ulasan baru · " + o.review.stars + "/5",
          review: true,
        });
    } else if (o.review?.repliedAt)
      entries.push({
        ...base,
        key: o.id + "-reply",
        at: o.review.repliedAt,
        title: "Mitra membalas ulasanmu",
      });
    for (const t of c.tickets.filter((t) => t.orderId === o.id)) {
      if (partner)
        entries.push({
          ...base,
          key: t.id,
          at: t.at,
          title: "Tiket baru",
          ticket: t.id,
        });
      t.updates?.forEach((u) => {
        if (partner === (u.status === "closed"))
          entries.push({
            ...base,
            key: t.id + u.status,
            at: u.at,
            title: "Tiket · " + ticketLabels[u.status],
            ticket: t.id,
          });
      });
    }
  }
  if (partner)
    for (const t of business(c).charges)
      entries.push({
        key: t.id,
        at: t.at,
        title:
          t.kind === "promotion" ? "Promosi diaktifkan" : "Penarikan berhasil",
        image: "wallet",
        orderId: "",
        transaction: t.id,
      });
  for (const log of c.platform?.audit ?? []) {
    const ticket = c.tickets.find((t) => t.id === log.ref);
    const job = c.orders.find((o) => o.id === ticket?.orderId);
    if (
      log.entity === "quality" &&
      ticket &&
      log.action !== "Catatan internal" &&
      (!partner || job?.makerId === primaryMaker)
    )
      entries.push({
        key: log.id,
        at: log.at,
        title: "Admin · " + log.action,
        image: job?.concept.design ?? "check",
        orderId: job?.id ?? "",
        ticket: ticket.id,
      });
    if (
      (partner && log.ref === primaryMaker) ||
      (!partner && log.ref === primaryBuyer)
    )
      entries.push({
        key: log.id,
        at: log.at,
        title: "Admin · " + log.action,
        image: partner ? "perca" : "rewards",
        orderId: "",
      });
  }
  return entries.sort((a, b) => b.at - a.at);
}
