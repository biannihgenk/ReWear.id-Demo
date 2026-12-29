import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { ecosystem } from "../src/data/ecosystem.ts";
import { send, markRead } from "../src/domain/chat.ts";
import { notices } from "../src/domain/notices.ts";
import { business } from "../src/domain/business.ts";
test("Chat keeps ownership, de-duplicates sends and marks only recipient notices", () => {
  const c = ecosystem(undefined, Date.now()).commerce;
  const order = c.orders.find((o) => o.messages?.length);
  const msg = { partner: true, id: "msg", at: Date.now(), text: "Sudah siap." };
  const updated = send(c, order.id, msg);
  assert.notEqual(updated, c);
  assert.equal(send(updated, order.id, msg), updated);
  assert.equal(send(c, c.orders.find((o) => o.makerId !== "perca").id, msg), c);
  assert.ok(notices(updated).some((n) => n.key === msg.id));
  assert.ok(!notices(updated, true).some((n) => n.key === msg.id));
  const seen = markRead(updated, false, [msg.id]);
  assert.ok(seen.read.includes(msg.id));
  assert.ok(!business(seen).partnerRead.includes(msg.id));
});
test("Studio validates, gates paid rendering, rejects simultaneous and duplicate submissions and caps successful calls", async (t) => {
  process.env.GEMINI_API_KEY = "local-test-only";
  process.env.GEMINI_PAID_IMAGES = "false";
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({
      candidates: [
        {
          content: {
            role: "model",
            parts: [
              {
                text: JSON.stringify({
                  status: calls === 1 ? "invalid" : "valid",
                  category: "Atasan",
                  complexity: "Sedang",
                  title: "Blus",
                  alternative: "Vest",
                  reason: "Longgar",
                  modifications: "Kelim",
                  reuse: "Lengan",
                  extra: "Katun",
                  technique: "Lipat",
                  panels: "Badan",
                  steps: "Satukan",
                  garment: "Kemeja",
                  design: "Crop",
                  check: "Cek serat",
                }),
              },
            ],
          },
        },
      ],
    });
  });
  const { POST } = await import("../src/app/api/studio/route.ts");
  const photo = (
    await sharp("public/buyer/kemeja.webp").resize(300).jpeg().toBuffer()
  ).toString("base64");
  const origin = "http://localhost";
  const post = (props = {}) =>
    POST(
      new Request(origin + "/api/studio", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost",
          origin,
        },
        body: JSON.stringify({
          brief: "crop",
          id: crypto.randomUUID(),
          photo,
          image: false,
          ...props,
        }),
      }),
    );
  assert.equal((await post({ photo: "bad" })).status, 400);
  assert.equal((await post({ image: true })).status, 403);
  assert.equal((await post()).status, 422);
  const id = crypto.randomUUID();
  const first = post({ id });
  assert.equal((await post()).status, 429);
  assert.equal((await first).status, 200);
  assert.equal((await post({ id })).status, 409);
  for (const status of [200, 200, 429])
    assert.equal((await post()).status, status);
  assert.equal(calls, 4);
});

import { openExample } from "../src/data/studio.ts";
import { correct, brief } from "../src/domain/production.ts";
import { transition } from "../src/domain/commerce.ts";
import { isAdvice } from "../src/domain/recommendation.ts";
test("Curated designs reuse one identity without charging credits and preserve distinct production references", () => {
  let s = ecosystem(undefined, Date.now());
  const credits = s.credits;
  const panels = new Set();
  for (const key of ["jaket", "jeans", "old-vest", "old-lurik", "old-botani"]) {
    s = openExample(s, key, Date.now());
    assert.equal(s.history[0].example, key);
    assert.equal(openExample(s, key, Date.now()), s);
    panels.add(brief(s.history[0], null).details["Panel & potong"]);
  }
  assert.equal(panels.size, 4);
  assert.equal(s.credits, credits);
  assert.equal(isAdvice({ garment: "shirt" }), false);
});
test("Correction must precede pre-cutting, stale specs cannot be submitted, and the approved snapshot is immutable", () => {
  const s = ecosystem(undefined, Date.now());
  const o = s.commerce.orders.find((o) => o.id === "demo0104");
  const step = (o, target, actor = "partner", inspection) =>
    transition(
      o,
      o.events.length,
      target,
      actor,
      Date.now(),
      "Tinjau",
      inspection,
    );
  const received = step(step(o, "accepted"), "received");
  const proposal = {
    width: 47,
    length: 46,
    notes: "Bahunya lebih sempit",
    at: Date.now(),
  };
  const checked = {
    fibres: true,
    seams: true,
    dimensions: true,
    decision: "adjust",
  };
  const current = correct(received, 0, proposal);
  assert.equal(correct(current, 0, proposal), current);
  assert.equal(step(current, "inspection", "partner", checked), current);
  const pending = step(current, "inspection", "partner", {
    ...checked,
    specVersion: 1,
  });
  assert.equal(pending.status, "inspection");
  assert.equal(correct(pending, 1, proposal), pending);
  const revised = correct(step(pending, "revision", "buyer"), 1, {
    ...proposal,
    length: 50,
  });
  const ok = step(
    step(revised, "inspection", "partner", { ...checked, specVersion: 2 }),
    "approved",
    "buyer",
  );
  assert.equal(ok.status, "approved");
  assert.equal(correct(ok, 2, proposal), ok);
  assert.deepEqual(
    ok.specs.map((x) => x.length),
    [46, 50],
  );
});
