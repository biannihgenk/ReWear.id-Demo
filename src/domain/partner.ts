import {
  amend,
  primaryMaker,
  closed,
  earnings,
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
  if (makerId !== primaryMaker) return c;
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
