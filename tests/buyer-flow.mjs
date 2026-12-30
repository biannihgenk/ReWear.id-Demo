import { catalog } from "../src/data/catalog.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + (process.env.PORT || 3000),
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.setDefaultTimeout(7500);
  const button = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const link = (name) =>
    page.getByRole("link", { name, exact: typeof name === "string" });
  const visible = (text) =>
    page.getByText(text, { exact: true }).first().waitFor();
  await page.goto("/buyer", { timeout: 60000 });
  await link("Inspirasi").click();
  await page.getByLabel("Cari desain").fill("zzzz");
  await button("Hapus filter").click();
  await page.getByLabel("Kategori").selectOption("Jaket");
  assert.equal(
    await page.locator(".design-card").count(),
    catalog.filter((d) => d.category === "Jaket").length,
  );
  await button("Simpan Jaket Crop Kawung").click();
  await visible("Disimpan ke koleksi");
  await button("Premium").click();
  await link(/Kemeja Senja/).click();
  await button(/Buka template/).click();
  await button("Batal").click();
  await button(/Buka template/).click();
  await button("Konfirmasi simulasi").click();
  await button("Pakai di Studio AI").click();
  const input = page.locator("input[type=file]");
  await input.setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("bad"),
  });
  await page.getByRole("main").getByRole("alert").waitFor();
  await input.setInputFiles([
    "public/buyer/kemeja.webp",
    "public/buyer/jeans.webp",
  ]);
  await button("Hapus foto 2").waitFor();
  await button("Tambah saku").click();
  await page.getByLabel("Arahan tambahan").fill("Saku kanan");
  await page.getByLabel(/Saya memastikan/).check();
  await button(/Buat konsep/).click();
  await button(/Referensi katalog|Sketsa konseptual/).waitFor();
  await visible("Saku kanan");
  await button("Foto 2").click();
  await button("Simpan Kemeja Senja").click();
  await visible("Disimpan ke koleksi");
  await page.reload();
  await visible("Saku kanan");
  await link("8 kredit AI").waitFor();
  await page
    .locator(".compare img")
    .first()
    .evaluate((img) => img.decode());
  await page.screenshot({ path: ".smoke/buyer-result.png" });
  await button("Ubah desain").click();
  await button("Manual").click();
  await button("Buat tas").click();
  await button("Streetwear").click();
  await button("Denim").click();
  await button("Buat tas").waitFor();
  await page.reload();
  await button("Buat tas").waitFor();
  await page.getByLabel(/Saya memastikan/).check();
  await button(/Buat konsep/).click();
  await button(/Referensi katalog|Sketsa konseptual/).waitFor();
  await link("7 kredit AI").waitFor();
  await link("Koleksi").click();
  await button("Hasil Studio").click();
  await link(/Kemeja Senja/)
    .first()
    .waitFor();
  await link("Riwayat desain").click();
  await link(/Tote Denim Boro/)
    .first()
    .click();
  await link("Lihat penjahit lokal").click();
  await link(/Jahit Bu Sari/).click();
  await visible("Karya pilihan");
  await link("Profil").click();
  await link("Kembali ke pilihan peran").click();
  await button("Reset").click();
  await button("Reset demo").click();
  await visible("Data demo telah dipulihkan.");
  await link(/Buyer/).click();
  await link("9 kredit AI").waitFor();
  await link("Koleksi").click();
  await link(/Rompi Kanopi/)
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Buyer journey OK");
} finally {
  await browser.close();
}
