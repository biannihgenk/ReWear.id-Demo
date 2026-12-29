import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".smoke", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({
  baseURL: "http://127.0.0.1:" + (process.env.PORT || 3000),
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
ctx.setDefaultTimeout(8000);
const errors = [];
ctx.on("page", (page) =>
  page.on("pageerror", (err) => errors.push(err.message)),
);
await ctx.route("**/api/studio", (r) => {
  errors.push("Unexpected AI request");
  return r.abort();
});
const p = await ctx.newPage();
const role = (page, type, name) =>
  page.getByRole(type, { name, exact: typeof name === "string" });
const click = (name) => role(p, "link", name).click();
const tap = (name) => role(p, "button", name).click();
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready);
  for (const width of [320, 360, 430, 768, 1280, 390]) {
    await p.setViewportSize({ width, height: width === 320 ? 640 : 844 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " " + width,
    );
    if (name === "chat") {
      const send = await role(p, "button", "Kirim pesan").boundingBox();
      const dock = await p.locator(".dock").boundingBox();
      assert.ok(
        send.y > 0 && send.y + send.height <= dock.y,
        "Composer visible at " + width,
      );
    }
    if ([320, 390].includes(width))
      await p.screenshot({
        path: ".smoke/comm-" + name + "-" + width + ".png",
        animations: "disabled",
      });
  }
};
async function send(page, text) {
  await page
    .getByLabel("Foto percakapan")
    .setInputFiles("public/buyer/stitch.webp");
  await role(page, "button", "Hapus lampiran").waitFor();
  await page.getByLabel("Pesan chat").fill(text);
  const sendButton = role(page, "button", "Kirim pesan");
  const bounds = await sendButton.boundingBox();
  const dock = await page.locator(".dock").boundingBox();
  assert.ok(
    bounds.y >= 0 && bounds.y + bounds.height <= dock.y,
    "Send photo above navigation",
  );
  await sendButton.click();
  await page.getByRole("log").getByText(text, { exact: true }).waitFor();
}
try {
  await p.goto("/buyer?view=orders");
  await p.locator(".order-row").first().waitFor();
  await shot("orders");
  await tap("Ringkasan Perlu respons");
  assert.equal(await p.locator(".order-row").count(), 2);
  await tap("Semua");
  await p.getByLabel("Cari pesanan").fill("RW-106");
  await p.locator(".order-row").click();
  await p.getByText("Proses jahit", { exact: true }).first().waitFor();
  await shot("detail");
  await click("Kembali");
  await click(/Percakapan/);
  await p.getByLabel("Cari percakapan").waitFor();
  await shot("inbox");
  await tap("Belum dibaca");
  await p.getByLabel("Cari percakapan").fill("RW-106");
  await click(/RW-106/);
  await p.getByLabel("Pesan chat").waitFor();
  await shot("chat");
  await send(p, "Ini contoh jahitan sisi");
  const mitra = await ctx.newPage();
  await mitra.goto("/partner?view=messages");
  await role(mitra, "button", "Belum dibaca").click();
  await role(mitra, "link", /Ini contoh jahitan sisi/).click();
  await role(mitra, "button", "Perbesar Foto pesanan").click();
  await role(mitra, "button", "Tutup foto").click();
  await role(mitra, "button", /Balas Ini contoh/).click();
  await role(mitra, "button", /Bagikan progres/).click();
  await mitra.setViewportSize({ width: 320, height: 640 });
  await p.goto("/buyer?view=inbox");
  await p.getByText("Tandai semua dibaca").waitFor();
  await send(mitra, "Jahitan sisi sudah diperkuat");
  await mitra.screenshot({ path: ".smoke/comm-maker.png" });
  await role(p, "button", /Jahitan sisi sudah diperkuat/).click();
  await p.getByRole("log").getByText("Jahitan sisi sudah diperkuat").waitFor();
  await p.reload();
  await click(/Detail pesanan/);
  await p.locator("summary").filter({ hasText: "Perjalanan pesanan" }).click();
  const timeline = p.locator("ol");
  await timeline.getByText("Jahitan sisi sudah diperkuat").waitFor();
  await timeline.getByRole("button", { name: "Perbesar Foto pesanan" }).click();
  await tap("Tutup foto");
  await shot("timeline");
  await p.goto("/buyer?view=messages");
  await tap("Belum dibaca");
  await p.getByLabel("Cari percakapan").fill("RW-106");
  await p.getByText("Tidak ada percakapan yang cocok.").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Order search, unread chat, photos, reply, notification, progress, refresh and responsive timeline OK",
  );
} finally {
  await browser.close();
}
