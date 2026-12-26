import test from "node:test";
import assert from "node:assert/strict";
import {
  initialBuyer,
  generate,
  selectTemplate,
  validBuyer,
  manualMatch,
} from "../src/domain/buyer.ts";
import { catalog } from "../src/data/catalog.ts";
test("templates require access and generation is charged once", () => {
  const seed = initialBuyer();
  assert.equal(selectTemplate(seed, catalog[1]), seed);
  assert.equal(generate(seed, "abc", 1), seed);
  const open = selectTemplate({ ...seed, owned: ["ikat"] }, catalog[1]);
  open.draft.photos = [{ source: "kemeja", name: "Kemeja" }];
  const next = generate(open, "abc", 1);
  assert.equal(next.credits, seed.credits - 1);
  assert.equal(next.history[0].design, "ikat");
  assert.equal(generate(next, "abc", 2), next);
  assert.equal(generate({ ...next, credits: 0 }, "def", 3).history.length, 1);
  assert.ok(validBuyer(next));
  assert.ok(!validBuyer({ ...next, draft: null }));
});
test("manual brief influences the reference and never unlocks a paid template", () => {
  const { draft } = initialBuyer();
  assert.equal(manualMatch({ ...draft, note: "buat tote" }).id, "boro");
  assert.equal(manualMatch({ ...draft, note: "Rok Perca Laras" }).price, 0);
});
