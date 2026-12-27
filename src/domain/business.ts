import { verified, validTime } from "./platform.ts";
import { businessRules as rules } from "../config/business.ts";
import { makerById, type Maker } from "../data/catalog.ts";
import {
  primaryMaker,
  primaryBuyer,
  amend,
  type Commerce,
  type Ticket,
  type Order,
} from "./commerce.ts";
import type { Photo } from "./buyer.ts";
import { makerOrders, summary } from "./partner.ts";

export type Work = {
  id: string;
  title: string;
  category: string;
  story: string;
  before: Photo;
  after: Photo;
};
export type Profile = {
  name: string;
  bio: string;
  skill: string;
  area: string;
  equipment: string;
  experience: string;
  available: boolean;
  portrait: Photo;
  studio: Photo;
};
export type Charge = {
  id: string;
  amount: number;
  at: number;
  kind: "withdraw" | "promotion";
  until?: number;
};
export type Business = {
  version: 1;
  profile: Profile;
  works: Work[];
  charges: Charge[];
  partnerRead: string[];
};
export type TicketUpdate = {
  status: "responded" | "repair" | "resolved" | "closed";
  message: string;
  at: number;
};
export const day = 86400000;
export function business(c: Commerce) {
  if (!c.business) throw Error("Ecosystem not initialized");
  return c.business;
}
export function changeBusiness(
  c: Commerce,
  fields: Partial<Business>,
): Commerce {
  return { ...c, business: { ...business(c), ...fields } };
}
export const promotionEnd = (b: Business) =>
  Math.max(0, ...b.charges.map((t) => t.until ?? 0));
export function publicMaker(c: Commerce, at: number): Maker {
  const b = business(c);
  return {
    ...makerById(primaryMaker)!,
    ...b.profile,
    sponsor:
      promotionEnd(b) > at &&
      verified(c, primaryMaker) &&
      !c.platform?.hidden.includes(primaryMaker),
  };
}
export function wallet(c: Commerce) {
  const totals = summary(makerOrders(c, primaryMaker));
  const spent = business(c).charges.reduce((sum, t) => sum + t.amount, 0);
  return { ...totals, available: totals.income - spent };
}
export function charge(
  c: Commerce,
  kind: Charge["kind"],
  id: string,
  amount: number,
  at: number,
  expectedCount: number,
) {
  const b = business(c);
  if (
    !validTime(at) ||
    !id ||
    expectedCount !== b.charges.length ||
    b.charges.some((t) => t.id === id) ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > wallet(c).available
  )
    return c;
  if (
    kind === "promotion" &&
    (amount !== rules.promotionPrice ||
      c.platform?.hidden.includes(primaryMaker) ||
      !b.profile.available ||
      !verified(c, primaryMaker))
  )
    return c;
  const entry: Charge = { id, kind, at, amount };
  if (kind === "promotion")
    entry.until = Math.max(at, promotionEnd(b)) + rules.promotionDays * day;
  return changeBusiness(c, { charges: [entry, ...b.charges] });
}
export function saveWork(c: Commerce, work: Work, edit: boolean) {
  const b = business(c);
  if (
    !work.title.trim() ||
    !work.story.trim() ||
    !work.before ||
    !work.after ||
    b.works.some((w) => w.id === work.id) !== edit
  )
    return c;
  return changeBusiness(c, {
    works: edit
      ? b.works.map((w) => (w.id === work.id ? work : w))
      : [work, ...b.works],
  });
}
export function reply(c: Commerce, id: string, text: string, at: number) {
  return amend(c, id, (o) =>
    o.makerId === primaryMaker &&
    o.review &&
    !o.review.reply &&
    text.trim() &&
    text.length <= 400
      ? { ...o, review: { ...o.review, reply: text.trim(), repliedAt: at } }
      : o,
  );
}
export const warrantyEnd = (o: Order) =>
  (o.settlement?.at ?? 0) + rules.warrantyHours * 3600000;
export const ticketStatus = (t: Ticket) => t.updates?.at(-1)?.status ?? "open";
export const ticketLabels = {
  open: "Baru",
  responded: "Direspons",
  repair: "Dalam perbaikan",
  resolved: "Menunggu konfirmasi",
  closed: "Ditutup",
};
export function openTicket(c: Commerce, t: Ticket) {
  const order = c.orders.find(
    (o) => o.id === t.orderId && o.buyerId === primaryBuyer,
  );
  if (
    !t.message.trim() ||
    t.message.length > 600 ||
    c.tickets.some((existing) => existing.id === t.id) ||
    (t.orderId && !order)
  )
    return c;
  if (
    t.kind === "warranty" &&
    (!order?.settlement ||
      t.at < order.settlement.at ||
      t.at > warrantyEnd(order) ||
      c.tickets.some(
        (existing) =>
          existing.orderId === t.orderId &&
          existing.kind === "warranty" &&
          ticketStatus(existing) !== "closed",
      ))
  )
    return c;
  return { ...c, tickets: [{ ...t, updates: [] }, ...c.tickets] };
}
export function updateTicket(
  c: Commerce,
  id: string,
  version: number,
  actor: "buyer" | "partner",
  update: TicketUpdate,
) {
  const t = c.tickets.find((t) => t.id === id);
  if (
    !t ||
    !update.message.trim() ||
    update.message.length > 500 ||
    (t.updates?.length ?? 0) !== version
  )
    return c;
  const o = c.orders.find((o) => o.id === t.orderId);
  if (o?.makerId !== primaryMaker || o.buyerId !== primaryBuyer) return c;
  const next = {
    open: "responded",
    responded: "repair",
    repair: "resolved",
    resolved: "closed",
    closed: "",
  }[ticketStatus(t)];
  if (next !== update.status || (next === "closed") !== (actor === "buyer"))
    return c;
  return {
    ...c,
    tickets: c.tickets.map((x) =>
      x.id === id ? { ...x, updates: [...(x.updates ?? []), update] } : x,
    ),
  };
}

// Reject partial snapshots instead of reseeding over an unreadable ledger.
export function validBusiness(c: Commerce) {
  const b = c.business;
  if (!b || b.version !== 1 || !b.profile) return false;
  const p = b.profile;
  const photo = (value: Photo) =>
    typeof value?.name === "string" &&
    (typeof value.source === "string" || value.source instanceof Blob);
  return (
    [p.name, p.bio, p.skill, p.equipment, p.experience, p.area].every(
      (s) => typeof s === "string" && !!s.trim(),
    ) &&
    photo(p.studio) &&
    photo(p.portrait) &&
    typeof p.available === "boolean" &&
    Array.isArray(b.works) &&
    b.works.every(
      (w) =>
        w &&
        typeof w.id === "string" &&
        typeof w.title === "string" &&
        typeof w.story === "string" &&
        typeof w.category === "string" &&
        photo(w.before) &&
        photo(w.after),
    ) &&
    Array.isArray(b.partnerRead) &&
    b.partnerRead.every((key) => typeof key === "string") &&
    Array.isArray(b.charges) &&
    b.charges.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        Number.isSafeInteger(t.amount) &&
        t.amount > 0 &&
        validTime(t.at) &&
        (t.kind === "withdraw"
          ? t.until === undefined
          : t.kind === "promotion" && validTime(t.until) && t.until! > t.at),
    ) &&
    new Set(b.charges.map((t) => t.id)).size === b.charges.length &&
    new Set(b.works.map((w) => w.id)).size === b.works.length &&
    c.tickets.every(
      (t) =>
        validTime(t.at) &&
        (!t.evidence || photo(t.evidence)) &&
        (t.responses === undefined ||
          (Array.isArray(t.responses) &&
            t.responses.every(
              (r) =>
                r &&
                validTime(r.at) &&
                typeof r.text === "string" &&
                typeof r.request === "string" &&
                ["Buyer", "Mitra"].includes(r.actor),
            ))) &&
        (t.updates === undefined ||
          (Array.isArray(t.updates) &&
            t.updates.every(
              (u) =>
                u &&
                Object.hasOwn(ticketLabels, u.status) &&
                typeof u.message === "string" &&
                validTime(u.at),
            ))),
    ) &&
    Number.isSafeInteger(wallet(c).available) &&
    wallet(c).available >= 0
  );
}

export function provideInformation(
  c: Commerce,
  ref: string,
  request: string,
  actor: "Buyer" | "Mitra",
  text: string,
  at: number,
) {
  const ticket = c.tickets.find((t) => t.id === ref);
  const order = c.orders.find((o) => o.id === ticket?.orderId);
  const question = c.platform?.audit.find(
    (a) =>
      a.entity === "quality" &&
      a.ref === ref &&
      a.action === "Informasi diminta",
  );
  if (
    !ticket ||
    !question ||
    question.id !== request ||
    !validTime(at) ||
    !text.trim() ||
    text.length > 500 ||
    ["closed", "resolved"].includes(ticketStatus(ticket)) ||
    (actor === "Mitra" && order?.makerId !== primaryMaker) ||
    (order && order.buyerId !== primaryBuyer) ||
    ticket.responses?.some((r) => r.actor === actor && r.request === request)
  )
    return c;
  return {
    ...c,
    tickets: c.tickets.map((t) =>
      t.id === ref
        ? {
            ...t,
            responses: [
              ...(t.responses ?? []),
              { actor, request, text: text.trim(), at },
            ],
          }
        : t,
    ),
  };
}
export function communications(c: Commerce, t: Ticket) {
  const questions = (c.platform?.audit ?? []).filter(
    (a) =>
      a.entity === "quality" &&
      a.ref === t.id &&
      a.action === "Informasi diminta",
  );
  const timeline = [
    ...questions.map((a) => ({
      title: "Admin meminta informasi",
      text: a.reason,
      at: a.at,
    })),
    ...(t.responses ?? []).map((a) => ({
      title: a.actor,
      text: a.text,
      at: a.at,
    })),
    ...(t.updates ?? []).map((u) => ({
      title: ticketLabels[u.status],
      text: u.message,
      at: u.at,
    })),
  ].sort((a, b) => a.at - b.at);
  return { timeline, latest: questions[0]?.id };
}
