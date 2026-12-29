import test from "node:test";
import assert from "node:assert/strict";
import { ecosystem } from "../src/data/ecosystem.ts";
import { consult, send, conversations, markRead } from "../src/domain/chat.ts";
import { pay, beginCheckout } from "../src/domain/commerce.ts";
import { wallet } from "../src/domain/business.ts";
import { notices } from "../src/domain/notices.ts";
const now = Date.now();
const photo = {
  name: "Jahitan",
  source: new Blob(["example"], { type: "image/jpeg" }),
};
test("Consultation, reply and photo follow only the matching checkout once", () => {
  const s = ecosystem(undefined, now);
  const { concept, messages } = s.commerce.consults[0];
  const m = {
    id: "reply-test",
    partner: false,
    reply: messages.at(-1).id,
    text: "Lurus",
    photo,
    at: now,
  };
  const c = consult(s.commerce, concept, m, true);
  assert.equal(c.orders.length, s.commerce.orders.length);
  assert.equal(consult(c, concept, m, true), c);
  const pending = beginCheckout(c, concept.id, "perca", "new-chat");
  const paid = pay(pending, s.history, pending.drafts[0], now + 1);
  assert.equal(paid.consults.length, 0);
  assert.equal(consult(paid, concept, { ...m, id: "stale" }, true), paid);
  const next = ecosystem({ ...s, commerce: paid }, now + 1000).commerce;
  assert.equal(next.consults.length, 0);
  const t = conversations(next, true)[0];
  assert.equal(t.order.id, "new-chat");
  assert.equal(t.last.photo.source.type, "image/jpeg");
  assert.equal(t.count, 2);
  assert.equal(conversations(markRead(next, true, [m.id]), true)[0].count, 1);
});
test("Photos cannot advance production, grant approval or change financial balances", () => {
  const c = ecosystem(undefined, now).commerce;
  const m = {
    id: "progress",
    at: now,
    text: "Jahitan",
    partner: true,
    progress: "sewing",
    photo,
  };
  const id = "demo0106";
  for (const bad of [
    { partner: false },
    { progress: "ready" },
    { reply: "missing" },
    { photo: { name: "x", source: "invalid" } },
  ])
    assert.equal(send(c, id, { ...m, ...bad }), c);
  const next = send(c, id, m);
  assert.equal(notices(next)[0].key, m.id);
  assert.equal(next.orders.find((o) => o.id === id).status, "sewing");
  for (const k of ["held", "available", "income"])
    assert.equal(wallet(next)[k], wallet(c)[k]);
  assert.equal(send(next, "demo0105", { ...m, progress: "approved" }), next);
});
