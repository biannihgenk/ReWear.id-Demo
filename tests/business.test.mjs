import assert from "node:assert/strict";
import { test } from "node:test";
import { initialBuyer } from "../src/domain/buyer.ts";
import { ecosystem } from "../src/data/ecosystem.ts";
import { businessRules } from "../src/config/business.ts";
import {
  beginCheckout,
  pay,
  buyerOrders,
  primaryMaker,
  balance,
  rating,
  reviewOrder,
  amend,
} from "../src/domain/commerce.ts";
import {
  changeBusiness,
  charge,
  day,
  openTicket,
  promotionEnd,
  publicMaker,
  reply,
  ticketStatus,
  updateTicket,
  wallet,
  warrantyEnd,
} from "../src/domain/business.ts";
import { notices } from "../src/domain/notices.ts";
import { makerOrders, operate } from "../src/domain/partner.ts";
const now = Date.UTC(2026, 11, 26);
const seed = () => ecosystem(undefined, now).commerce;
test("Nara and Studio Perca share nine jobs, other customers retain their own orders, reviews and points", () => {
  const c = seed();
  assert.equal(c.orders.length, 24);
  assert.equal(new Set(c.orders.map((o) => o.buyerId)).size, 12);
  assert.equal(new Set(c.orders.map((o) => o.makerId)).size, 6);
  assert.equal(balance(c), 150);
  const shared = buyerOrders(c).filter((o) => o.makerId === primaryMaker);
  assert.equal(shared.length, 9);
  for (const status of ["paid", "inspection", "sewing", "completed"])
    assert.ok(shared.some((o) => o.status === status));
  const isConsult = (e) =>
    !e.orderId &&
    c.consults?.some(
      (t) =>
        t.concept.id === e.consult && t.messages.some((m) => m.id === e.key),
    );
  assert.ok(
    notices(c).every(
      (e) => isConsult(e) || buyerOrders(c).some((o) => o.id === e.orderId),
    ),
  );
  assert.ok(
    notices(c, true).every(
      (e) =>
        isConsult(e) ||
        e.transaction ||
        makerOrders(c, primaryMaker).some((o) => o.id === e.orderId),
    ),
  );
  const pending = beginCheckout(c, shared[0].concept.id, "sari", "another");
  const placed = pay(pending, [shared[0].concept], pending.drafts[0], now);
  assert.equal(placed.orders[0].makerId, "sari");
  assert.deepEqual(wallet(placed), wallet(c));
  assert.deepEqual(
    operate(placed, primaryMaker, "another", 1, { target: "accepted" }, now),
    placed,
  );
});
test("Upgrade retains existing photos, credits, draft and payment, repeated open cannot duplicate seed", () => {
  const legacy = initialBuyer();
  const concept = { ...seed().orders[0].concept, id: "user-design" };
  legacy.history = [concept];
  legacy.credits = 2;
  legacy.saved = [concept.id];
  const pending = beginCheckout(legacy.commerce, concept.id, "sari", "legacy");
  legacy.commerce = pay(pending, legacy.history, pending.drafts[0], now);
  legacy.commerce = beginCheckout(
    legacy.commerce,
    concept.id,
    "perca",
    "legacy-draft",
  );
  const upgraded = ecosystem(legacy, now);
  assert.equal(upgraded.credits, 2);
  assert.equal(upgraded.history[0], concept);
  assert.ok(upgraded.saved.includes(concept.id));
  assert.deepEqual(upgraded.commerce.drafts, legacy.commerce.drafts);
  assert.equal(upgraded.commerce.orders[0], legacy.commerce.orders[0]);
  assert.equal(upgraded.commerce.orders.length, 25);
  assert.deepEqual(ecosystem(upgraded, now + day), upgraded);
  const invalid = structuredClone(upgraded);
  invalid.commerce.business.charges.push(invalid.commerce.business.charges[0]);
  assert.equal(ecosystem(invalid, now), null);
  assert.equal(
    ecosystem(
      {
        ...upgraded,
        commerce: { ...upgraded.commerce, business: { version: 1 } },
      },
      now,
    ),
    null,
  );
});
test("Withdrawals exclude escrow, repeated requests and invalid amounts", () => {
  const c = seed(),
    { available, held } = wallet(c);
  assert.equal(available, 493500);
  for (const amount of [0, -1, NaN, 2.3, available + 1, available + held])
    assert.equal(charge(c, "withdraw", "x", amount, now, 3), c);
  const next = charge(c, "withdraw", "x", available, now, 3);
  assert.equal(wallet(next).available, 0);
  assert.equal(wallet(next).held, held);
  assert.equal(charge(next, "withdraw", "y", 1, now, 4), next);
});
test("Promotion extends active term, expires and cannot charge twice or operate while paused", () => {
  const c = seed(),
    { promotionPrice: fee, promotionDays } = businessRules;
  const expiry = promotionEnd(c.business);
  const next = charge(c, "promotion", "new", fee, now, 3);
  assert.equal(wallet(next).available, wallet(c).available - fee);
  assert.equal(promotionEnd(next.business), expiry + day * promotionDays);
  assert.ok(
    !publicMaker(c, expiry).sponsor && publicMaker(next, expiry).sponsor,
  );
  assert.equal(charge(next, "promotion", "new", fee, now, 4), next);
  assert.equal(charge(next, "promotion", "stale", fee, now, 3), next);
  const pending = beginCheckout(c, "design", primaryMaker, "next");
  const paused = changeBusiness(pending, {
    profile: { ...c.business.profile, available: false },
  });
  assert.equal(beginCheckout(paused, "other", primaryMaker, "x"), paused);
  assert.equal(
    pay(
      paused,
      [{ ...c.orders[0].concept, id: "design" }],
      paused.drafts[0],
      now,
    ),
    paused,
  );
  assert.equal(charge(paused, "promotion", "new", fee, now, 3), paused);
});
test("Warranty is time limited, versioned, and only the buyer confirms resolution", () => {
  const c = seed(),
    t = c.tickets[0],
    order = c.orders.find((o) => o.id === t.orderId);
  assert.equal(warrantyEnd(order), order.settlement.at + 2 * day);
  assert.equal(openTicket(c, { ...t, id: "again" }), c);
  const empty = { ...c, tickets: [] };
  assert.equal(openTicket(empty, { ...t, at: warrantyEnd(order) + 1 }), empty);
  assert.equal(
    openTicket(empty, { ...t, at: warrantyEnd(order) }).tickets.length,
    1,
  );
  let state = c;
  for (const [i, status] of [
    "responded",
    "repair",
    "resolved",
    "closed",
  ].entries()) {
    const u = { status, at: now + i, message: "Perbaikan kelim" };
    const actor = status === "closed" ? "buyer" : "partner";
    assert.equal(
      updateTicket(state, t.id, i, actor === "buyer" ? "partner" : "buyer", u),
      state,
    );
    state = updateTicket(state, t.id, i, actor, u);
    assert.equal(ticketStatus(state.tickets[0]), status);
    assert.equal(updateTicket(state, t.id, i, actor, u), state);
  }
});
test("Rating and reply follow the same settlement exactly once", () => {
  const c = seed(),
    maker = publicMaker(c, now);
  const o = buyerOrders(c).find((o) => o.settlement && !o.review);
  const review = { stars: 5, comment: "Rapi!", at: now };
  const next = amend(c, o.id, (x) => reviewOrder(x, review));
  assert.equal(rating(maker, c).count, 10);
  assert.equal(rating(maker, next).value, "4,73");
  const replied = reply(next, o.id, "Terima kasih", now + 100);
  assert.deepEqual(reply(replied, o.id, "Ulang", now + 200), replied);
  assert.ok(notices(replied).some((n) => n.key === o.id + "-reply"));
  assert.deepEqual(wallet(next), wallet(c));
});
