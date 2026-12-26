import assert from "node:assert/strict";
import { test } from "node:test";
import { validBuyer } from "../src/domain/buyer.ts";
import { transition, balance, validCommerce } from "../src/domain/commerce.ts";
import { makerOrders, operate, summary } from "../src/domain/partner.ts";
import { ecosystem } from "../src/data/ecosystem.ts";
const safe = { fibres: true, seams: true, dimensions: true, decision: "safe" };
function setup() {
  const state = ecosystem(undefined, 10000000);
  state.commerce.orders = state.commerce.orders.filter(
    (o) => o.status === "paid" || o.status === "accepted",
  );
  return state;
}
test("Seed timeline persists once, with the right buyer and maker", () => {
  const s = ecosystem(undefined, 10000000);
  assert.ok(validBuyer(s));
  assert.deepEqual(ecosystem(s, 11000000), s);
  assert.equal(makerOrders(s.commerce, "sari").length, 2);
  const { held, income, pending } = summary(makerOrders(s.commerce, "perca"));
  assert.equal(held, 351000);
  assert.equal(income, 643500);
  assert.equal(pending.length, 1);
  assert.ok(s.history.some((h) => h.id === pending[0].concept.id));
});
test("Only the active owner can process the current version", () => {
  const { commerce: c } = setup();
  const o = c.orders.find((o) => o.status === "paid");
  const accept = { target: "accepted" };
  assert.equal(operate(c, "sari", o.id, 1, accept, 10000000), c);
  const other = { ...c, orders: [{ ...o, makerId: "sari" }] };
  assert.equal(
    operate(other, "perca", o.id, 1, accept, 10000000).orders.find(
      (x) => x.id === o.id,
    ),
    other.orders[0],
  );
  const next = operate(c, "perca", o.id, 1, accept, 10000000);
  assert.equal(summary(next.orders).held, 117000);
  assert.deepEqual(
    operate(next, "perca", o.id, 1, { target: "received" }, 11000000),
    next,
  );
});
test("Receipt and a full physical check are required before a pattern can be approved", () => {
  const o = setup().commerce.orders.find((o) => o.status === "accepted");
  const step = (x, target, check, note = "") =>
    transition(x, x.events.length, target, "partner", 10000000, note, check);
  assert.equal(step(o, "inspection", safe), o);
  const received = step(o, "received");
  assert.equal(step(received, "cutting"), received);
  assert.equal(step(received, "inspection"), received);
  assert.equal(
    step(received, "inspection", { ...safe, seams: false }),
    received,
  );
  assert.equal(
    step(received, "inspection", { ...safe, decision: "adjust" }),
    received,
  );
  const inspected = step(received, "inspection", safe, "Serat kuat");
  assert.equal(step(inspected, "cutting"), inspected);
  const approved = transition(
    inspected,
    inspected.events.length,
    "approved",
    "buyer",
    11000000,
  );
  assert.equal(step(approved, "cutting").status, "cutting");
});
test("Cancellation requires buyer consent and refunds points exactly once with no commission", () => {
  const { commerce: c } = setup();
  const o = c.orders.find((o) => o.status === "accepted");
  const received = transition(
    o,
    o.events.length,
    "received",
    "partner",
    10000000,
  );
  const request = transition(
    received,
    received.events.length,
    "cancelPending",
    "partner",
    10000001,
    "Serat rapuh",
    { ...safe, decision: "cancel" },
  );
  assert.equal(request.refund, undefined);
  assert.equal(
    transition(
      request,
      request.events.length,
      "cancelled",
      "partner",
      10000002,
    ),
    request,
  );
  assert.equal(
    transition(request, request.events.length, "approved", "buyer", 10000002),
    request,
  );
  const cancelled = transition(
    request,
    request.events.length,
    "cancelled",
    "buyer",
    10000002,
  );
  assert.ok(validCommerce({ ...c, orders: [cancelled] }));
  assert.equal(cancelled.refund.amount, o.payment.amount);
  assert.equal(cancelled.settlement, undefined);
  assert.equal(summary([cancelled]).held, 0);
  assert.equal(
    transition(
      cancelled,
      cancelled.events.length,
      "cancelled",
      "buyer",
      10000003,
    ),
    cancelled,
  );
  const paid = c.orders.find((o) => o.status === "paid");
  const discounted = {
    ...paid,
    quote: {
      ...paid.quote,
      pointsUsed: 50,
      discount: 5000,
      total: paid.quote.total - 5000,
    },
    payment: { ...paid.payment, amount: paid.payment.amount - 5000 },
  };
  const rejected = transition(
    discounted,
    1,
    "rejected",
    "partner",
    10000000,
    "Kapasitas penuh",
  );
  assert.equal(rejected.refund.points, 50);
  assert.equal(balance({ ...c, orders: [rejected] }), 0);
  assert.equal(rejected.settlement, undefined);
});
