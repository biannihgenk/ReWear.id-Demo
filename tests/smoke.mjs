import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { sessionKey } from "../src/data/demo-session.ts";
import { roles } from "../src/domain/demo.ts";
import { perspectives } from "../src/data/seed.ts";

const port = Number(process.env.PORT ?? 3000);
const dev = process.argv.includes("--dev");
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + port,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push([msg.location().url, msg.text()]);
  });
  async function open(path) {
    const response = await page.goto(path, { timeout: 60000 });
    assert.equal(response.status(), 200, path);
    await page.evaluate(() => document.fonts.ready);
  }
  async function verifyLayout(name) {
    for (const width of [320, 360, 375, 390, 393, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      );
      assert.ok(fits, name + " overflows " + width);
      for (const target of await page
        .locator("a:visible,button:visible,input:visible")
        .all()) {
        const box = await target.boundingBox();
        assert.ok(
          box.width >= 44 && box.height >= 44,
          name + " touch target at " + width,
        );
      }
      if ([360, 390, 1280].includes(width)) {
        await page.evaluate(() =>
          Promise.all(
            Array.from(document.images, (img) => {
              img.loading = "eager";
              return img.decode();
            }),
          ),
        );
        await page.screenshot({
          path: ".smoke/" + name + "-" + width + ".png",
          fullPage: true,
        });
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    console.log(name, "layout OK");
  }
  await open("/");
  assert.equal(new URL(page.url()).pathname, "/demo");
  await verifyLayout("demo");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.ok(
    await page
      .getByRole("link", { name: /Buyer/ })
      .evaluate((el) => el.matches(":focus-visible")),
  );
  for (const role of roles) {
    const title = perspectives[role].title;
    if (role === "buyer") await page.keyboard.press("Enter");
    else await page.getByRole("link", { name: new RegExp(title) }).click();
    await page
      .getByRole("heading", {
        name:
          role === "buyer"
            ? "Halo, Nara!"
            : role === "partner"
              ? "Studio Perca"
              : "Ringkasan bisnis",
      })
      .waitFor();
    await verifyLayout(role);
    await page
      .getByRole("link", {
        name: "ReWear.id, kembali ke pilihan peran",
        exact: true,
      })
      .click();
    await page.getByText("Terakhir dibuka · " + title).waitFor();
    await page.reload();
    await page.getByText("Terakhir dibuka · " + title).waitFor();
  }
  await page.getByRole("link", { name: /Buyer/ }).click();
  await page.getByRole("link", { name: "Profil", exact: true }).click();
  await page.getByText("Nara · Profil demo").waitFor();
  await page
    .getByRole("navigation", { name: "Ganti peran demo" })
    .getByRole("link", { name: "Fashion Maker" })
    .click();
  await page.getByRole("heading", { name: "Studio Perca" }).waitFor();
  await page
    .getByRole("link", {
      name: "ReWear.id, kembali ke pilihan peran",
      exact: true,
    })
    .click();
  await page.getByText("Terakhir dibuka · Fashion Maker").waitFor();
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Reset").click();
  await page.getByRole("dialog").waitFor();
  assert.ok(
    await button("Batal").evaluate((el) => el === document.activeElement),
  );
  await page.keyboard.press("Escape");
  assert.ok(
    await button("Reset").evaluate((el) => el === document.activeElement),
  );
  await page.evaluate(() => localStorage.setItem("unrelated", "keep"));
  await button("Reset").click();
  await button("Reset demo").click();
  await page.getByText("Data demo telah dipulihkan.").waitFor();
  assert.equal(
    await page.evaluate(() => localStorage.getItem("unrelated")),
    "keep",
  );
  assert.equal(
    await page.evaluate((key) => localStorage.getItem(key), sessionKey),
    null,
  );
  await page.evaluate((key) => localStorage.setItem(key, "{"), sessionKey);
  await page.reload();
  await page.getByText(/Data demo tidak terbaca/).waitFor();
  await page.evaluate(() => {
    Storage.prototype.removeItem = () => {
      throw Error("denied");
    };
  });
  await button("Reset").click();
  await button("Reset demo").click();
  await page.getByText(/Pilihan belum terhapus/).waitFor();
  console.log("navigation, reload, reset, focus, corrupt storage OK");
  if (dev) {
    await open("/design-system");
    await verifyLayout("preview");
    const field = page.getByLabel("Nama desain");
    await field.fill("");
    await button("Cek isian").click();
    assert.equal(await field.evaluate((el) => el.validity.valid), false);
    await button("Pulihkan").click();
    assert.equal(await field.inputValue(), "Jaket denim");
    await button("Cek isian").click();
    await page.getByText("Nama desain valid.").waitFor();
  } else {
    const response = await page.request.get("/design-system");
    assert.equal(response.status(), 404);
  }
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("denied");
      },
    }),
  );
  await open("/demo");
  await page.getByText(/Browser memblokir/).waitFor();
  await page.getByRole("link", { name: /Buyer/ }).click();
  await page.getByText(/Browser tidak bisa menyimpan/).waitFor();
  assert.deepEqual(errors, []);
  console.log("preview policy, blocked storage, console OK", browser.version());
} finally {
  await browser.close();
}
