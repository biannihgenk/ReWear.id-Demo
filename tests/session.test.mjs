import test from "node:test";
import assert from "node:assert/strict";
import { createDemoRepository, sessionKey } from "../src/data/demo-session.ts";
import { roles } from "../src/domain/demo.ts";
function fixture() {
  const store = new Map([["another.application", "keep"]]);
  const open = () =>
    createDemoRepository(() => ({
      getItem: (key) => store.get(key) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    }));
  return { open, store };
}
test("each active role survives reopening, reset removes only demo state", () => {
  const { open, store } = fixture();
  assert.equal(open().read(), null);
  for (const role of roles) {
    assert.ok(open().save(role));
    assert.equal(open().read(), role);
  }
  assert.ok(open().save(null));
  assert.equal(open().read(), null);
  assert.equal(store.get("another.application"), "keep");
});
test("unknown role, broken JSON and old schemas can be replaced", () => {
  const { open, store } = fixture();
  for (const value of [
    "{",
    "null",
    '{"version":1,"activeRole":"root"}',
    '{"version":0,"activeRole":"buyer"}',
  ]) {
    store.set(sessionKey, value);
    assert.equal(open().read(), "invalid");
    assert.ok(open().save("buyer"));
    assert.equal(open().read(), "buyer");
  }
});
test("access denied and quota failures do not escape", () => {
  const denied = () => {
    throw Error("blocked");
  };
  const blocked = createDemoRepository(denied);
  assert.equal(blocked.read(), "unavailable");
  assert.equal(blocked.save(null), false);
  const full = createDemoRepository(() => ({ setItem: denied }));
  assert.equal(full.save("partner"), false);
});
