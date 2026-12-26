import { designById, makerById } from "../data/catalog.ts";
import type { Buyer, Concept } from "./buyer.ts";
import {
  amend,
  beginCheckout,
  closed,
  earnings,
  pay,
  transition,
  type Commerce,
  type Inspection,
  type Order,
  type Status,
} from "./commerce.ts";

export function makerOrders(c: Commerce, makerId: string) {
  return c.orders
    .filter((o) => o.makerId === makerId)
    .sort((a, b) => a.payment.at - b.payment.at);
}
export const needsWork = (o: Order) =>
  ["paid", "received", "revision", "approved", "ready"].includes(o.status);
export function summary(orders: Order[]) {
  const active = orders.filter((o) => !closed(o));
  const pending = active.filter((o) => o.status === "paid");
  const working = active.filter((o) => o.status !== "paid");
  const held = working.reduce(
    (total, o) => total + earnings(o.quote).makerNet,
    0,
  );
  const income = orders.reduce(
    (total, o) => total + (o.settlement?.makerNet ?? 0),
    0,
  );
  return { active, pending, working, held, income };
}
export type Operation = {
  target: Status;
  note?: string;
  inspection?: Inspection;
};
export function operate(
  c: Commerce,
  makerId: string,
  id: string,
  version: number,
  action: Operation,
  at: number,
) {
  if (!c.portal?.active || c.portal.makerId !== makerId) return c;
  return amend(c, id, (order) => {
    if (order.makerId !== makerId) return order;
    const next = transition(
      order,
      version,
      action.target,
      "partner",
      at,
      action.note,
      action.inspection,
    );
    return next === order ? order : { ...next, managed: true };
  });
}
// Explicitly opted-in practice orders follow the same checkout and pricing path as Buyer orders.
export function practiceOrders(
  state: Buyer,
  makerId: string,
  at: number,
): Buyer {
  const maker = makerById(makerId);
  if (!maker || state.commerce.orders.some((o) => o.makerId === makerId))
    return state;
  const designs =
    makerId === "perca" ? ["kawung", "boro"] : maker.portfolio.slice(0, 2);
  let commerce = state.commerce;
  const history = [...state.history];
  for (const [i, key] of designs.entries()) {
    const item = designById(key)!;
    const id = crypto.randomUUID();
    const created = at - (i + 1) * 3600000;
    const source =
      key === "boro" ? "jeans" : key === "kawung" ? "jaket" : "kemeja";
    const concept: Concept = {
      id: crypto.randomUUID(),
      design: key,
      created,
      mode: "Template",
      template: key,
      photos: [{ name: "Pakaian latihan", source }],
      material: item.material,
      style: item.style,
      changes: [],
      note: i ? "Jaga warna asli kain." : "Pertahankan detail jahitan asli.",
    };
    history.push(concept);
    const pending = beginCheckout(commerce, concept.id, makerId, id);
    const draft = pending.drafts[0]!;
    if (i) draft.handover = "courier";
    commerce = pay(pending, history, draft, created);
    commerce = amend(commerce, id, (o) => {
      const order = {
        ...o,
        buyerName: "Nara · Latihan",
        measurements: { chest: 92, waist: 74, sleeve: 56 },
      };
      return i
        ? {
            ...transition(order, 1, "accepted", "partner", created + 60000),
            managed: true,
          }
        : order;
    });
  }
  return {
    ...state,
    commerce,
    history: history.sort((a, b) => b.created - a.created),
  };
}
