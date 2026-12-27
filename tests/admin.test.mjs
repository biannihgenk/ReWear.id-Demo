import { test } from "node:test";
import assert from "node:assert/strict";
import { ecosystem } from "../src/data/ecosystem.ts";
import {
  analytics,
  ledger,
  sum,
  exportCSV,
  makerTotals,
} from "../src/domain/analytics.ts";
import {
  platform,
  visible,
  buyTemplate,
  switchPlan,
  conceptInfo,
} from "../src/domain/platform.ts";
import { administer } from "../src/domain/administration.ts";
import { generate, selectTemplate } from "../src/domain/buyer.ts";
import {
  available,
  beginCheckout,
  pay,
  primaryMaker,
} from "../src/domain/commerce.ts";
import {
  wallet,
  charge,
  publicMaker,
  ticketStatus,
  day,
} from "../src/domain/business.ts";
import { plans, businessRules as rules } from "../src/config/business.ts";
const at = Date.UTC(2026, 11, 27, 4);
const fresh = () => ecosystem(undefined, at);
function apply(s, cmd, ref, reason = "Test change") {
  const n = platform(s.commerce).audit.length;
  return administer(s, cmd, ref, reason, "audit-" + n, at, n);
}
test("All four sources reconcile to receipts by event date, excluding escrow, refunds, payouts and released wages", () => {
  const s = fresh(),
    c = s.commerce,
    rows = ledger(c);
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  for (const days of [0, 7, 30, 90]) {
    const d = analytics(s, at, days);
    const total = (k) => d.trend.reduce((n, x) => n + x[k], 0);
    assert.equal(total("gmv"), d.gmv);
    assert.equal(total("income"), d.income);
    assert.equal(total("orders"), d.orders.length);
    assert.equal(total("partners"), sum(d.rows, "release"));
    assert.equal(
      d.income,
      ["commission", "subscription", "template", "promotion"].reduce(
        (n, k) => n + sum(d.rows, k),
        0,
      ),
    );
    assert.equal(
      sum(d.rows, "commission") + sum(d.rows, "release"),
      d.completed.reduce((n, o) => n + o.quote.sewing, 0),
    );
  }
  const d = analytics(s, at, 0);
  assert.equal(
    d.escrow +
      sum(rows, "refund") +
      d.completed.reduce((n, o) => n + o.payment.amount, 0),
    d.gmv,
  );
  assert.equal(makerTotals(c, primaryMaker).available, wallet(c).available);
  assert.equal(makerTotals(c, primaryMaker).held, wallet(c).held);
  assert.equal(analytics(s, at + 100 * day, 7).income, 0);
  const promo = charge(c, "promotion", "next", rules.promotionPrice, at, 3);
  const raised = { ...s, commerce: promo };
  assert.equal(
    analytics(raised, at, 0).income,
    d.income + rules.promotionPrice,
  );
  const paused = apply(
    raised,
    { entity: "promotions", action: "placement" },
    primaryMaker,
  );
  assert.equal(publicMaker(paused.commerce, at).sponsor, false);
  assert.deepEqual(ledger(paused.commerce), ledger(promo));
});
test("Existing ecosystem migrates once, broken references and dates do not reseed", () => {
  const s = fresh();
  delete s.commerce.platform;
  const upgraded = ecosystem(s, at);
  assert.equal(upgraded.commerce.orders, s.commerce.orders);
  assert.deepEqual(ecosystem(upgraded, at + day), upgraded);
  for (const change of [
    (p) => delete p.secondaryPromo.at,
    (p) => (p.secondaryPromo.maker = "missing"),
    (p) => (p.sales[0].at = 1e19),
    (p) => (p.sales[0].buyer = "missing"),
    (p) => p.sales.push(p.sales[0]),
  ]) {
    const bad = structuredClone(upgraded);
    change(bad.commerce.platform);
    assert.equal(ecosystem(bad, at), null);
  }
});
test("Curation and account pause block new business. Existing orders survive and adjustments must be valid, reasoned and current", () => {
  const s = fresh(),
    c = s.commerce,
    ref = "demo-buyer";
  const cmd = { entity: "buyers", action: "credits", delta: 2 };
  for (const delta of [-100, 1.5, Infinity, 0])
    assert.equal(apply(s, { ...cmd, delta }, ref), s);
  assert.equal(apply(s, cmd, ref, " "), s);
  const edited = apply(s, cmd, ref);
  assert.equal(edited.credits, s.credits + 2);
  assert.equal(administer(edited, cmd, ref, "duplicate", "x", at, 0), edited);
  const paused = apply(s, { entity: "buyers", action: "account" }, ref);
  assert.equal(
    beginCheckout(paused.commerce, "x", "perca", "test"),
    paused.commerce,
  );
  const approved = {
    entity: "makers",
    action: "curate",
    status: "verified",
    reviewed: true,
  };
  assert.equal(apply(s, { ...approved, reviewed: false }, "budi"), s);
  assert.ok(available(apply(s, approved, "budi").commerce, "budi"));
  const draft = beginCheckout(c, s.history[0].id, "perca", "test");
  const limited = apply(
    { ...s, commerce: draft },
    { ...approved, status: "revision" },
    "perca",
  );
  assert.equal(
    pay(limited.commerce, s.history, draft.drafts[0], at),
    limited.commerce,
  );
  assert.deepEqual(c.orders, limited.commerce.orders);
});
test("Plan and template receipts are idempotent and historical designs retain their original terms", () => {
  let s = fresh();
  const base = analytics(s, at, 0).income;
  const t = s.commerce.platform.templates.find((t) => t.id === "ikat");
  s = buyTemplate(s, t, "purchase", at);
  assert.equal(buyTemplate(s, t, "purchase2", at), s);
  s = switchPlan(s, "premium", "ultra", "ultra1", at);
  assert.equal(switchPlan(s, "premium", "ultra", "ultra2", at), s);
  s = selectTemplate(s, t);
  s.draft.photos = [{ source: "jeans", name: "Test" }];
  const n = s.credits;
  s = generate(s, "custom-work", at);
  assert.equal(s.credits, n);
  const saved = apply(
    s,
    {
      entity: "templates",
      action: "save",
      template: { ...t, title: "Edited", published: false, price: 99999 },
    },
    t.id,
  );
  assert.equal(conceptInfo(saved.history[0]).title, t.title);
  assert.ok(visible(saved).some((item) => item.id === t.id));
  assert.equal(
    analytics(saved, at, 0).income,
    base + t.price + plans.ultra.price,
  );
  assert.deepEqual(ecosystem(saved, at + day), saved);
});
test("Quality actions do not bypass production or change funds. Admin cannot close an unresolved ticket", () => {
  const s = fresh(),
    id = "ticket-111",
    cmd = { entity: "quality", action: "close" };
  assert.equal(apply(s, cmd, id), s);
  const resolved = apply(s, { ...cmd, action: "resolve" }, id);
  const done = apply(resolved, cmd, id);
  assert.equal(ticketStatus(done.commerce.tickets[0]), "closed");
  assert.deepEqual(ledger(done.commerce), ledger(s.commerce));
  assert.equal(apply(done, cmd, id), done);
});
test("CSV quotes delimiters and neutralizes spreadsheet formula prefixes", () => {
  const s = fresh();
  s.commerce.name = ' =1,"buyer"';
  const csv = exportCSV(ledger(s.commerce));
  assert.ok(csv.includes("' =1," + '""buyer""'));
});
