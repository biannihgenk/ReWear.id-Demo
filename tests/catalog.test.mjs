import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { catalog, makers, looks } from "../src/data/catalog.ts";
import { collections, stories } from "../src/data/editorial.ts";
import { ecosystem } from "../src/data/ecosystem.ts";
import { rating } from "../src/domain/commerce.ts";
import { selectTemplate, generate } from "../src/domain/buyer.ts";
import { buyTemplate, validPlatform } from "../src/domain/platform.ts";
import { brief } from "../src/domain/production.ts";
const now = Date.now();
test("Catalog upgrade preserves curation, edited templates and customer activity", () => {
  const s = ecosystem(undefined, now);
  const p = s.commerce.platform;
  delete p.catalogEdition;
  p.templates = p.templates.slice(0, 9);
  p.templates[0].title = "Arsip khusus";
  p.curation.sari = "revision";
  for (const m of makers.slice(6)) delete p.curation[m.id];
  const next = ecosystem(s, now + 1);
  assert.ok(validPlatform(next.commerce.platform));
  assert.equal(next.commerce.platform.templates.length, catalog.length);
  assert.equal(next.commerce.platform.templates[0].title, "Arsip khusus");
  assert.equal(next.commerce.platform.curation.sari, "revision");
  for (const k of ["saved", "owned", "history", "draft"])
    assert.deepEqual(s[k], next[k]);
  for (const k of ["orders", "consults", "read"])
    assert.deepEqual(s.commerce[k], next.commerce[k]);
  assert.deepEqual(ecosystem(next, now + 2), next);
});
test("All collections, portfolio references, photos and Studio templates resolve", async () => {
  const s = ecosystem(undefined, now),
    ids = new Set(catalog.map((t) => t.id));
  assert.equal(ids.size, catalog.length);
  assert.equal(new Set(makers.map((m) => m.id)).size, makers.length);
  const photos = new Set(ids);
  for (const id of looks) {
    assert.ok(ids.has(id) && collections.includes(stories[id].collection));
    photos.add("look-" + id);
  }
  for (const m of makers) {
    photos.add(m.id);
    photos.add("atelier-" + m.id);
    for (const k of m.portfolio) assert.ok(ids.has(k));
    if (m.reviews) assert.equal(rating(m, s.commerce).count, m.reviews.length);
  }
  for (const t of s.commerce.platform.templates.slice(9)) {
    photos.add("old-" + t.id);
    const ready = t.price ? buyTemplate(s, t, "unlock-" + t.id, now) : s;
    const active = selectTemplate(ready, t);
    active.draft.photos = [{ name: "sample", source: "jaket" }];
    const c = generate(active, "try-" + t.id, now).history[0];
    assert.equal(c.design, t.id);
    assert.equal(brief(c, null).complexity, t.complexity);
  }
  for (const id of photos) {
    const meta = await sharp("public/buyer/" + id + ".webp").metadata();
    assert.ok(meta.width > 240, id);
  }
});
