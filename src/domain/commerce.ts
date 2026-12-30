import { validAdjustment, type Adjustment } from "./production.ts";
import {
  paused,
  validTime,
  verified,
  conceptInfo,
  type Platform,
} from "./platform.ts";
import { businessRules as rules } from "../config/business.ts";
import { makerById, type Maker } from "../data/catalog.ts";
import type { Business, TicketUpdate } from "./business.ts";
import type { Photo, Concept } from "./buyer.ts";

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
  rejected: "Pesanan ditolak",
  received: "Kain diterima mitra",
  cancelPending: "Permintaan pembatalan",
  cancelled: "Pesanan dibatalkan",
  packing: "Pengemasan",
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
export type Inspection = {
  specVersion?: number;
  fibres: boolean;
  seams: boolean;
  dimensions: boolean;
  decision: "safe" | "adjust" | "cancel";
};
export type OrderEvent = {
  inspection?: Inspection;
  status: Status;
  at: number;
  actor: Actor;
  note: string;
};
export type Review = {
  reply?: string;
  repliedAt?: number;
  stars: number;
  comment: string;
  at: number;
};
export type Message = {
  photo?: Photo;
  reply?: string;
  progress?: Status;
  id: string;
  at: number;
  partner: boolean;
  text: string;
};
function validAttachment(photo: Photo) {
  if (!photo || typeof photo.name !== "string") return false;
  const { source } = photo;
  if (typeof source === "string")
    return ["check", "stitch", "parcel"].includes(source);
  return (
    source instanceof Blob &&
    source.type === "image/jpeg" &&
    source.size > 0 &&
    source.size <= 8 * 1024 * 1024
  );
}
export function validMessages(messages: Message[] | undefined) {
  if (messages === undefined) return true;
  if (!Array.isArray(messages)) return false;
  const ids = new Set<string>();
  for (const m of messages) {
    if (
      !m ||
      typeof m.id !== "string" ||
      !m.id ||
      ids.has(m.id) ||
      typeof m.partner !== "boolean" ||
      !Number.isSafeInteger(m.at) ||
      typeof m.text !== "string" ||
      !m.text.trim() ||
      m.text.length > 500 ||
      (m.reply !== undefined && !ids.has(m.reply)) ||
      (m.progress !== undefined &&
        (!m.partner || !Object.hasOwn(labels, m.progress))) ||
      (m.photo !== undefined && !validAttachment(m.photo))
    )
      return false;
    ids.add(m.id);
  }
  return true;
}
export type Order = Checkout & {
  buyerId: string;
  buyerName?: string;
  managed?: boolean;
  refund?: { amount: number; points: number; at: number };
  concept: Concept;
  measurements: Measurements | null;
  quote: ReturnType<typeof quote>;
  payment: { id: string; amount: number; at: number; simulated: true };
  specs?: Adjustment[];
  qc?: string[];
  qcAt?: number;
  messages?: Message[];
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
  kind?: "warranty" | "help";
  evidence?: Photo;
  responses?: {
    actor: "Buyer" | "Mitra";
    request: string;
    text: string;
    at: number;
  }[];
  updates?: TicketUpdate[];
  id: string;
  orderId: string;
  message: string;
  at: number;
};
export type Commerce = {
  communicationVersion?: 1;
  consults?: { concept: Concept; messages: Message[] }[];
  business?: Business;
  platform?: Platform;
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
export const primaryBuyer = "demo-buyer";
export const primaryMaker = "perca";
export const orderCode = (id: string) =>
  "RW-" +
  (/^demo0\d{3}$/.test(id) ? id.slice(-3) : id.slice(0, 8).toUpperCase());
export const makerName = (c: Commerce, id: string) =>
  id === primaryMaker && c.business
    ? c.business.profile.name
    : makerById(id)?.name;
export const buyerOrders = (c: Commerce) =>
  c.orders.filter((o) => o.buyerId === primaryBuyer);
export const available = (c: Commerce, id: string) =>
  verified(c, id) &&
  (id !== primaryMaker || c.business?.profile.available !== false);
export function balance(c: Commerce) {
  return buyerOrders(c).reduce(
    (total, o) =>
      total +
      (o.settlement?.points ?? 0) -
      o.quote.pointsUsed +
      (o.refund?.points ?? 0),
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
    paused(c) ||
    !available(c, makerId) ||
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
  if (paused(c) || !concept || !maker || !available(c, draft.makerId)) return c;
  const price = quote(maker, concept, draft);
  if (
    price.pointsUsed > balance(c) ||
    !Number.isSafeInteger(price.total) ||
    price.total < 0
  )
    return c;
  const consult =
    draft.makerId === primaryMaker
      ? c.consults?.find((t) => t.concept.id === concept.id)
      : undefined;
  const order: Order = {
    messages: consult?.messages,
    ...draft,
    buyerId: primaryBuyer,
    buyerName: c.name,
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
    ...(consult ? { consults: c.consults?.filter((t) => t !== consult) } : {}),
    orders: [order, ...c.orders],
  };
}
export function nextStatuses(order: Order): Status[] {
  switch (order.status) {
    case "paid":
      return ["accepted", "rejected"];
    case "accepted":
      return ["received"];
    case "received":
    case "revision":
      return ["inspection", "cancelPending"];
    case "cancelPending":
      return ["cancelled", "revision"];
    case "cancelled":
    case "rejected":
      return [];
    case "inspection":
      return ["approved", "revision"];
    case "approved":
      return order.events.at(-2)?.status === "inspection" &&
        (!order.managed || !!order.events.at(-2)?.inspection) &&
        order.events.at(-1)?.status === "approved" &&
        order.events.at(-1)?.actor === "buyer"
        ? ["cutting"]
        : [];
    case "cutting":
      return ["sewing"];
    case "sewing":
      return ["packing"];
    case "packing":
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
  ["approved", "revision", "completed", "paid", "cancelled"].includes(target)
    ? "buyer"
    : "partner";
export function amend(
  c: Commerce,
  id: string,
  edit: (o: Order) => Order,
): Commerce {
  return { ...c, orders: c.orders.map((o) => (o.id === id ? edit(o) : o)) };
}
export const closed = (o: Order) =>
  ["completed", "cancelled", "rejected"].includes(o.status);
export function earnings(price: Order["quote"]) {
  const commission = Math.round((price.sewing * price.commissionPercent) / 100);
  return { commission, makerNet: price.sewing - commission };
}
export function transition(
  order: Order,
  version: number,
  target: Status,
  actor: Actor,
  at: number,
  note = "",
  inspection?: Inspection,
): Order {
  if (
    version !== order.events.length ||
    !nextStatuses(order).includes(target) ||
    actorFor(target) !== actor
  )
    return order;
  if (
    note.length > 400 ||
    (["revision", "rejected", "cancelPending"].includes(target) && !note.trim())
  )
    return order;
  const event: OrderEvent = { status: target, actor, at, note: note.trim() };
  if (target === "inspection" || target === "cancelPending") {
    if (!inspection?.fibres || !inspection.seams || !inspection.dimensions)
      return order;
    const allowed =
      target === "cancelPending" ? ["cancel"] : ["safe", "adjust"];
    if (
      !allowed.includes(inspection.decision) ||
      (inspection.decision === "adjust" && !note.trim())
    )
      return order;
    if ((inspection.specVersion ?? 0) !== (order.specs?.length ?? 0))
      return order;
    event.inspection = inspection;
    if (inspection.decision === "adjust")
      event.note = "Usulan penyesuaian · " + note.trim();
  }
  if (target === "inspection" && !event.note) {
    const revision = order.events.at(-1);
    event.note =
      revision?.status === "revision"
        ? "Pola disesuaikan mengikuti permintaanmu: " + revision.note
        : "Kain layak diolah. " + conceptInfo(order.concept).detail;
  }
  const updated: Order = {
    ...order,
    status: target,
    events: [...order.events, event],
  };
  if (target === "completed" && !order.settlement) {
    updated.settlement = {
      ...earnings(order.quote),
      points: rules.completionPoints,
      at,
    };
  }
  if (target === "rejected" || target === "cancelled") {
    updated.refund = {
      amount: order.payment.amount,
      points: order.quote.pointsUsed,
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
  return buyerOrders(c)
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
    (!o.specs || (Array.isArray(o.specs) && o.specs.every(validAdjustment))) &&
    (!o.qc ||
      (Array.isArray(o.qc) && o.qc.every((v) => typeof v === "string"))) &&
    (o.qcAt === undefined || Number.isSafeInteger(o.qcAt)) &&
    validMessages(o.messages) &&
    validCheckout(o) &&
    o.concept?.id === o.conceptId &&
    !!conceptInfo(o.concept) &&
    Array.isArray(o.concept.changes) &&
    Array.isArray(o.concept.photos) &&
    !!o.concept.photos[0] &&
    Number.isSafeInteger(o.quote?.total) &&
    o.quote.total >= 0 &&
    o.payment?.amount === o.quote.total &&
    validTime(o.payment.at) &&
    typeof o.payment.id === "string" &&
    o.payment.simulated === true &&
    (o.managed === undefined || typeof o.managed === "boolean") &&
    (o.buyerName === undefined || typeof o.buyerName === "string") &&
    (["cancelled", "rejected"].includes(o.status)
      ? o.refund?.amount === o.payment.amount &&
        o.refund.points === o.quote.pointsUsed &&
        validTime(o.refund.at)
      : !o.refund) &&
    Number.isSafeInteger(o.quote.pointsUsed) &&
    Array.isArray(o.events) &&
    o.events[0]?.status === "paid" &&
    o.events.at(-1)?.status === o.status &&
    o.events.every(
      (e) =>
        e &&
        Object.hasOwn(labels, e.status) &&
        e.actor === actorFor(e.status) &&
        validTime(e.at),
    ) &&
    (o.status === "completed"
      ? !!o.settlement &&
        Number.isSafeInteger(o.settlement.points) &&
        o.settlement.makerNet === earnings(o.quote).makerNet &&
        o.settlement.commission === earnings(o.quote).commission &&
        validTime(o.settlement.at) &&
        (!o.review ||
          (Number.isInteger(o.review.stars) &&
            o.review.stars >= 1 &&
            o.review.stars <= 5 &&
            typeof o.review.comment === "string"))
      : !o.settlement && !o.review)
  );
}
export function validCommerce(value: unknown): value is Commerce {
  const c = value as Commerce | undefined;
  return (
    c?.version === 1 &&
    (!c.consults ||
      (Array.isArray(c.consults) &&
        c.consults.every(
          (t) =>
            t?.concept?.id &&
            Array.isArray(t.messages) &&
            validMessages(t.messages),
        ))) &&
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
  const archive = maker.reviews ?? [];
  const count = reviews.length + archive.length;
  const stars = count
    ? reviews.reduce(
        (sum, o) => sum + o.review!.stars,
        archive.reduce((n, r) => n + r.stars, 0),
      ) / count
    : 0;
  return {
    stars,
    count,
    value: count ? stars.toFixed(2).replace(".", ",") : "Baru",
  };
}
