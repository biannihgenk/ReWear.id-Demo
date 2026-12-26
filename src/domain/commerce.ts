import { businessRules as rules } from "../config/business.ts";
import { designById, makerById, type Maker } from "../data/catalog.ts";
import type { Concept } from "./buyer.ts";

export type Measurements = { chest: number; waist: number; sleeve: number };
export type Handover = "direct" | "courier";
export type Checkout = {
  id: string;
  makerId: string;
  conceptId: string;
  handover: Handover;
  note: string;
  redeem: boolean;
};
export const labels = {
  paid: "Pembayaran diterima",
  accepted: "Desain layak dikerjakan",
  inspection: "Menunggu persetujuan pola",
  revision: "Revisi diminta",
  approved: "Pola disetujui",
  cutting: "Pemotongan kain",
  sewing: "Proses jahit",
  ready: "Siap diserahkan",
  shipping: "Dalam pengiriman",
  delivered: "Sudah diserahkan",
  completed: "Pesanan selesai",
};
export type Status = keyof typeof labels;
type Actor = "buyer" | "partner";
export type OrderEvent = {
  status: Status;
  at: number;
  actor: Actor;
  note: string;
};
export type Review = { stars: number; comment: string; at: number };
export type Order = Checkout & {
  buyerId: string;
  concept: Concept;
  measurements: Measurements | null;
  quote: ReturnType<typeof quote>;
  payment: { id: string; amount: number; at: number; simulated: true };
  events: OrderEvent[];
  status: Status;
  settlement?: {
    commission: number;
    makerNet: number;
    points: number;
    at: number;
  };
  review?: Review;
};
export type Ticket = {
  id: string;
  orderId: string;
  message: string;
  at: number;
};
export type Commerce = {
  version: 1;
  name: string;
  measurements: Measurements | null;
  plus: boolean;
  drafts: Checkout[];
  orders: Order[];
  read: string[];
  tickets: Ticket[];
};
export function newCommerce(name: string): Commerce {
  return {
    version: 1,
    name,
    measurements: null,
    plus: false,
    drafts: [],
    orders: [],
    read: [],
    tickets: [],
  };
}
export function validMeasurements(m: Measurements) {
  return (
    [m.chest, m.waist, m.sleeve].every(Number.isFinite) &&
    m.chest >= 40 &&
    m.chest <= 200 &&
    m.waist >= 35 &&
    m.waist <= 200 &&
    m.sleeve >= 15 &&
    m.sleeve <= 100
  );
}
export function balance(c: Commerce) {
  return c.orders.reduce(
    (total, o) => total + (o.settlement?.points ?? 0) - o.quote.pointsUsed,
    0,
  );
}
export function quote(maker: Maker, concept: Concept, draft: Checkout) {
  const sewing = maker.fee;
  const material = rules.materials[concept.material] ?? 0;
  const shipping = draft.handover === "courier" ? rules.courierFee : 0;
  const discount = draft.redeem ? rules.redemptionValue : 0;
  return {
    sewing,
    material,
    shipping,
    discount,
    pointsUsed: draft.redeem ? rules.redemptionPoints : 0,
    total: sewing + material + shipping - discount,
    commissionPercent: rules.sewingCommissionPercent,
  };
}
export function beginCheckout(
  c: Commerce,
  conceptId: string,
  makerId: string,
  id: string,
) {
  if (
    !makerById(makerId) ||
    c.drafts.some(
      (d) =>
        d.id === id || (d.conceptId === conceptId && d.makerId === makerId),
    ) ||
    c.orders.some((o) => o.id === id)
  )
    return c;
  const draft: Checkout = {
    id,
    makerId,
    conceptId,
    note: "",
    redeem: false,
    handover: "direct",
  };
  return { ...c, drafts: [draft, ...c.drafts] };
}
export function pay(
  c: Commerce,
  history: Concept[],
  expected: Checkout,
  at: number,
): Commerce {
  const draft = c.drafts.find((d) => d.id === expected.id);
  if (
    !draft ||
    c.orders.some((o) => o.id === draft.id) ||
    draft.conceptId !== expected.conceptId ||
    draft.makerId !== expected.makerId ||
    draft.handover !== expected.handover ||
    draft.redeem !== expected.redeem ||
    draft.note !== expected.note ||
    draft.note.length > 400 ||
    !["courier", "direct"].includes(draft.handover)
  )
    return c;
  const concept = history.find((item) => item.id === draft.conceptId);
  const maker = makerById(draft.makerId);
  if (!concept || !maker) return c;
  const price = quote(maker, concept, draft);
  if (
    price.pointsUsed > balance(c) ||
    !Number.isSafeInteger(price.total) ||
    price.total < 0
  )
    return c;
  const order: Order = {
    ...draft,
    buyerId: "demo-buyer",
    concept,
    measurements: c.measurements,
    quote: price,
    payment: {
      id: "PAY-" + draft.id,
      amount: price.total,
      at,
      simulated: true,
    },
    status: "paid",
    events: [
      { status: "paid", at, actor: "buyer", note: "Pembayaran simulasi" },
    ],
  };
  return {
    ...c,
    drafts: c.drafts.filter((d) => d.id !== draft.id),
    orders: [order, ...c.orders],
  };
}
export function nextStatuses(order: Order): Status[] {
  switch (order.status) {
    case "paid":
      return ["accepted"];
    case "accepted":
    case "revision":
      return ["inspection"];
    case "inspection":
      return ["approved", "revision"];
    case "approved":
      return order.events.at(-1)?.status === "approved" &&
        order.events.at(-1)?.actor === "buyer"
        ? ["cutting"]
        : [];
    case "cutting":
      return ["sewing"];
    case "sewing":
      return ["ready"];
    case "ready":
      return [order.handover === "courier" ? "shipping" : "delivered"];
    case "shipping":
      return ["delivered"];
    case "delivered":
      return ["completed"];
    case "completed":
      return [];
  }
}
export const actorFor = (target: Status): Actor =>
  ["approved", "revision", "completed", "paid"].includes(target)
    ? "buyer"
    : "partner";
export function amend(
  c: Commerce,
  id: string,
  edit: (o: Order) => Order,
): Commerce {
  return { ...c, orders: c.orders.map((o) => (o.id === id ? edit(o) : o)) };
}
export function transition(
  order: Order,
  version: number,
  target: Status,
  actor: Actor,
  at: number,
  note = "",
): Order {
  if (
    version !== order.events.length ||
    !nextStatuses(order).includes(target) ||
    actorFor(target) !== actor
  )
    return order;
  if (target === "revision" && (!note.trim() || note.length > 400))
    return order;
  const event: OrderEvent = { status: target, actor, at, note: note.trim() };
  if (target === "inspection") {
    const revision = order.events.at(-1);
    event.note =
      revision?.status === "revision"
        ? "Pola disesuaikan mengikuti permintaanmu: " + revision.note
        : "Kain layak diolah. " + designById(order.concept.design)!.detail;
  }
  const updated = {
    ...order,
    status: target,
    events: [...order.events, event],
  };
  if (target === "completed" && !order.settlement) {
    const commission = Math.round(
      (order.quote.sewing * order.quote.commissionPercent) / 100,
    );
    updated.settlement = {
      commission,
      makerNet: order.quote.sewing - commission,
      points: rules.completionPoints,
      at,
    };
  }
  return updated;
}
export function reviewOrder(o: Order, review: Review): Order {
  if (
    o.status !== "completed" ||
    o.review ||
    !Number.isInteger(review.stars) ||
    review.stars < 1 ||
    review.stars > 5 ||
    review.comment.length > 400
  )
    return o;
  return { ...o, review: { ...review, comment: review.comment.trim() } };
}
export function notifications(c: Commerce) {
  return c.orders
    .flatMap((o) =>
      o.events.map((event, index) => ({
        ...event,
        key: o.id + "-" + index,
        orderId: o.id,
        design: o.concept.design,
      })),
    )
    .sort((a, b) => b.at - a.at);
}
function validCheckout(d: Checkout) {
  return (
    !!d &&
    typeof d.id === "string" &&
    typeof d.conceptId === "string" &&
    !!makerById(d.makerId) &&
    typeof d.note === "string" &&
    typeof d.redeem === "boolean" &&
    (d.handover === "direct" || d.handover === "courier")
  );
}
function validOrder(o: Order) {
  return (
    validCheckout(o) &&
    o.concept?.id === o.conceptId &&
    !!designById(o.concept.design) &&
    Array.isArray(o.concept.changes) &&
    Array.isArray(o.concept.photos) &&
    !!o.concept.photos[0] &&
    Number.isSafeInteger(o.quote?.total) &&
    o.quote.total >= 0 &&
    o.payment?.amount === o.quote.total &&
    o.payment.simulated === true &&
    Number.isSafeInteger(o.quote.pointsUsed) &&
    Array.isArray(o.events) &&
    o.events[0]?.status === "paid" &&
    o.events.at(-1)?.status === o.status &&
    o.events.every(
      (e) =>
        e &&
        Object.hasOwn(labels, e.status) &&
        e.actor === actorFor(e.status) &&
        Number.isFinite(e.at),
    ) &&
    (o.status === "completed"
      ? Number.isSafeInteger(o.settlement?.points)
      : !o.settlement && !o.review)
  );
}
export function validCommerce(value: unknown): value is Commerce {
  const c = value as Commerce | undefined;
  return (
    c?.version === 1 &&
    typeof c.name === "string" &&
    typeof c.plus === "boolean" &&
    (c.measurements === null ||
      (!!c.measurements && validMeasurements(c.measurements))) &&
    Array.isArray(c.read) &&
    c.read.every((key) => typeof key === "string") &&
    Array.isArray(c.tickets) &&
    c.tickets.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.orderId === "string" &&
        typeof t.message === "string",
    ) &&
    Array.isArray(c.drafts) &&
    c.drafts.every(validCheckout) &&
    Array.isArray(c.orders) &&
    c.orders.every(validOrder) &&
    new Set([...c.orders, ...c.drafts].map((record) => record.id)).size ===
      c.orders.length + c.drafts.length
  );
}
export function rating(maker: Maker, c: Commerce) {
  const reviews = c.orders.filter((o) => o.makerId === maker.id && o.review);
  const count = maker.count + reviews.length;
  const stars =
    (Number(maker.rating.replace(",", ".")) * maker.count +
      reviews.reduce((sum, o) => sum + o.review!.stars, 0)) /
    count;
  return { stars, count, value: stars.toFixed(1).replace(".", ",") };
}
