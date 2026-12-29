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
  const id = crypto.randomUUID();
  const first = post({ id });
  assert.equal((await post()).status, 429);
  assert.equal((await first).status, 200);
  assert.equal((await post({ id })).status, 409);
  for (const status of [200, 200, 429])
    assert.equal((await post()).status, status);
  assert.equal(calls, 3);
});
