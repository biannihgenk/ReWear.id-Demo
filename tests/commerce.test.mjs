import { test } from "node:test";
import assert from "node:assert/strict";
import { generate, initialBuyer, restoreBuyer } from "../src/domain/buyer.ts";
import {
  beginCheckout,
  pay,
  transition,
  reviewOrder,
  balance,
  notifications,
  validMeasurements,
  validCommerce,
} from "../src/domain/commerce.ts";

function setup(handover = "courier") {
  const s = initialBuyer();
  s.draft.photos = [{ source: "jaket", name: "Jaket denim" }];
  s.draft.template = "kawung";
  const { history } = generate(s, "design", 1);
  const c = beginCheckout(s.commerce, "design", "sari", "order");
  c.drafts[0].handover = handover;
  const draft = c.drafts[0];
  const paid = pay(c, history, draft, 2);
  return { history, c, draft, paid, order: paid.orders[0] };
}
const step = (order, status, actor = "partner", note = "") =>
  transition(
    order,
    order.events.length,
    status,
    actor,
    order.events.length + 2,
    note,
    status === "inspection"
      ? { fibres: true, seams: true, dimensions: true, decision: "safe" }
      : undefined,
  );
test("Payment consumes exactly one checkout and rejects stale terms, missing design and insufficient points", () => {
  const { history, c, draft, paid, order } = setup();
  assert.equal(beginCheckout(c, "design", "sari", "repeat"), c);
  assert.equal(pay(c, [], draft, 2), c);
  assert.equal(pay(c, history, { ...draft, note: "stale" }, 2), c);
  assert.equal(pay(paid, history, draft, 3), paid);
  assert.equal(paid.drafts.length, 0);
  assert.equal(paid.orders.length, 1);
  assert.equal(order.concept.photos[0].source, "jaket");
  assert.equal(order.payment.amount, 82000);
  assert.equal(order.settlement, undefined);
  assert.equal(reviewOrder(order, { stars: 4, comment: "", at: 4 }), order);
  draft.redeem = true;
  assert.equal(pay(c, history, draft, 3), c);
  assert.ok(validCommerce(paid));
});
test("Cutting needs buyer approval on the latest inspection, even after revision", () => {
  const { order } = setup();
  const check = step(step(step(order, "accepted"), "received"), "inspection");
  assert.equal(step(check, "cutting"), check);
  assert.equal(step(check, "approved"), check);
  assert.equal(step(check, "revision", "buyer", " "), check);
  const revision = step(check, "revision", "buyer", "Ubah saku");
  assert.equal(step(revision, "approved", "buyer"), revision);
  const revised = step(revision, "inspection");
  assert.match(revised.events.at(-1).note, /Ubah saku/);
  assert.equal(
    transition(revised, check.events.length, "approved", "buyer", 10),
    revised,
  );
  const approved = step(revised, "approved", "buyer");
  assert.equal(step(approved, "cutting").status, "cutting");
  assert.equal(step(approved, "cutting", "buyer"), approved);
});
for (const handover of ["direct", "courier"])
  test(
    handover + " · commission, reward, redemption and review are recorded once",
    () => {
      const { history, paid, order } = setup(handover);
      let result = step(
        step(step(step(order, "accepted"), "received"), "inspection"),
        "approved",
        "buyer",
      );
      for (const status of ["cutting", "sewing", "packing", "ready"])
        result = step(result, status);
      if (handover === "courier") {
        assert.equal(step(result, "delivered"), result);
        result = step(result, "shipping");
      } else assert.equal(step(result, "shipping"), result);
      const delivered = step(result, "delivered");
      assert.equal(delivered.settlement, undefined);
      const done = step(delivered, "completed", "buyer");
      assert.equal(step(done, "completed", "buyer"), done);
      assert.equal(done.settlement.commission, 5500);
      assert.equal(done.settlement.makerNet, 49500);
      assert.equal(reviewOrder(done, { stars: 6, comment: "", at: 40 }), done);
      const reviewed = reviewOrder(done, { stars: 5, comment: "Rapi", at: 40 });
      assert.equal(
        reviewOrder(reviewed, { stars: 4, comment: "", at: 41 }),
        reviewed,
      );
      const c = { ...paid, orders: [reviewed] };
      assert.equal(balance(c), 50);
      assert.equal(notifications(c).length, done.events.length);
      const pending = beginCheckout(c, "design", "sari", "second");
      pending.drafts[0].redeem = true;
      const again = pay(pending, history, pending.drafts[0], 50);
      assert.equal(balance(again), 0);
      assert.equal(again.orders[0].quote.total, 62000);
      assert.equal(again.orders[0].settlement, undefined);
    },
  );
test("Size data requires a complete set of finite dimensions", () => {
  assert.ok(validMeasurements({ chest: 92, waist: 74, sleeve: 56 }));
  assert.ok(!validMeasurements({ chest: 92, waist: 0, sleeve: 56 }));
  assert.ok(!validMeasurements({ chest: 92, waist: 74, sleeve: NaN }));
});

test("Phase 03A designs migrate intact and damaged commerce is never treated as an empty order book", () => {
  const { paid, history, order } = setup();
  const old = { ...initialBuyer(), history, credits: 4, saved: ["design"] };
  delete old.commerce;
  const migrated = restoreBuyer(old);
  assert.equal(migrated.credits, 4);
  assert.deepEqual(migrated.history, history);
  assert.deepEqual(migrated.saved, ["design"]);
  assert.deepEqual(migrated.commerce.orders, []);
  assert.equal(
    restoreBuyer({ ...old, commerce: { ...paid, orders: [order, order] } }),
    null,
  );
  assert.equal(
    restoreBuyer({
      ...old,
      commerce: { ...paid, orders: [{ ...order, payment: null }] },
    }),
    null,
  );
});
