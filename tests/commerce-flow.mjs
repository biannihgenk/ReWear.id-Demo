import { makers } from "../src/data/catalog.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:" + (process.env.PORT || 3000),
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error")
      errors.push(msg.location().url + " " + msg.text());
  });
  page.setDefaultTimeout(10000);
  const button = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const link = (name) =>
    page.getByRole("link", { name, exact: typeof name === "string" });
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const tap = async (...names) => {
    for (const name of names) await button(name).click();
  };
  const visit = async (name) => link(name).click();
  async function inspect(view) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() =>
      Promise.all([...document.images].map((img) => img.decode())),
    );
    for (const width of [320, 360, 390, 430, 768]) {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
        view + " overflow at " + width,
      );
      if (width === 390 || width === 320)
        await page.screenshot({
          path: ".smoke/" + view + "-" + width + ".png",
          animations: "disabled",
        });
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await page.goto("/buyer", { timeout: 60000 });
  await visit("Mulai Studio AI");
  await tap("Jaket denim", /Jaket Crop Kawung/, "Tambah saku");
  await page.getByLabel("Arahan tambahan").fill("Pertahankan kancing");
  await tap(/Buat konsep/);
  await visit("Lihat penjahit lokal");
  await page.getByLabel("Cari penjahit").fill("zzzz");
  await tap("Atur ulang filter", "Denim");
  assert.equal(
    await page.locator(".maker-row").count(),
    makers.filter((m) => m.skill.includes("Denim")).length,
  );
  await tap("Semua");
  await page.getByLabel("Urutkan mitra").selectOption("Harga terendah");
  assert.match(
    await page.locator(".maker-row").first().innerText(),
    /Rajut Maya/,
  );
  await page.getByLabel("Lokasi").selectOption("Lowokwaru");
  await see("Sponsor");
  await visit(/Jahit Bu Sari/);
  await visit("Kembali");
  assert.equal(await page.getByLabel("Lokasi").inputValue(), "Lowokwaru");
  await visit(/Jahit Bu Sari/);
  await tap("Rok Perca Laras", "Pesan dengan penjahit ini");
  await see("Pertahankan kancing");
  await inspect("checkout");
  await visit("Perbarui ukuran");
  await page.getByLabel(/Lingkar pinggang/).clear();
  await tap("Simpan profil");
  await page.getByRole("main").getByRole("alert").waitFor();
  await page.getByLabel(/Lingkar pinggang/).fill("74");
  await page.getByLabel(/Panjang lengan/).fill("56");
  await tap("Simpan profil");
  await see("Dada 92 cm · Pinggang 74 cm · Lengan 56 cm");
  await page.getByRole("radio", { name: /Kurir lokal/ }).check();
  await page.getByLabel("Catatan untuk penjahit").fill("Benang senada");
  await tap("Bayar · Rp82.000", "Batal");
  const checkout = page.url();
  await visit("Kembali");
  await tap("Pesan dengan penjahit ini");
  await button("Bayar · Rp82.000").waitFor();
  assert.equal(page.url(), checkout);
  assert.equal(
    await page.getByLabel("Catatan untuk penjahit").inputValue(),
    "Benang senada",
  );
  await tap("Bayar · Rp82.000");
  await inspect("payment");
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  await tap("Bayar · Rp82.000", "Bayar simulasi");
  await see("Pesanan berhasil dibuat");
  await inspect("confirmation");
  await page.goto(checkout);
  await visit("Lacak pesanan");
  await tap(
    "Validasi kelayakan desain",
    "Konfirmasi kain diterima",
    "Periksa kain dan kirim pola",
  );
  await button("Setujui pola").waitFor();
  await inspect("inspection");
  assert.equal(await button("Mulai pemotongan").count(), 0);
  await tap("Minta revisi", "Kirim revisi");
  await see("Tuliskan perubahan yang kamu inginkan.");
  await page.getByLabel("Apa yang perlu diubah?").fill("Lebarkan saku");
  await tap("Kirim revisi");
  await see("Lebarkan saku");
  assert.equal(await button("Setujui pola").count(), 0);
  await tap("Periksa kain dan kirim pola");
  await button("Setujui pola").waitFor();
  await page.reload();
  await page
    .getByText(/Pola disesuaikan.*Lebarkan saku/)
    .first()
    .waitFor();
  await tap(
    "Setujui pola",
    "Setujui pemotongan",
    "Mulai pemotongan",
    "Mulai menjahit",
  );
  await button("Mulai mengemas").waitFor();
  await inspect("sewing");
  await tap(
    "Mulai mengemas",
    "Selesaikan jahitan",
    "Kirim dengan kurir",
    "Serahkan pakaian",
    "Konfirmasi penerimaan",
    "Selesaikan pesanan",
  );
  await button("Simpan ulasan").waitFor();
  await inspect("completion");
  await tap("Simpan ulasan");
  await see("Pilih jumlah bintang terlebih dahulu.");
  await tap("5 bintang");
  await page.getByLabel("Ulasan penjahit").fill("Jahitan rapi");
  await tap("Simpan ulasan");
  await see("Ulasanmu · 5/5");
  await page.locator(".testimonial").getByText("Jahitan rapi").waitFor();
  await page.reload();
  await see("Jahitan rapi");
  assert.equal(await button("Simpan ulasan").count(), 0);
  await visit(/50 Eco-Points/);
  await see("200 poin");
  await visit("Lihat pesanan");
  await tap("Selesai");
  assert.equal(await page.locator(".order-row").count(), 4);
  await page.locator(".order-row").first().click();
  await visit("Bantuan pesanan ini");
  await page.getByLabel("Jelaskan kendalamu").fill("Cara merawat batik?");
  await tap("Simpan tiket demo");
  await see("Tiket tersimpan");
  await visit("Notifikasi");
  await tap("Tandai semua dibaca");
  await page.locator(".unread").first().waitFor({ state: "hidden" });
  await page.reload();
  await button("Tandai semua dibaca").waitFor();
  assert.ok(await button("Tandai semua dibaca").isDisabled());
  await visit("Profil");
  await visit(/Kredit AI & paket/);
  await tap(
    "Kembali ke paket gratis",
    "Ubah paket",
    "Upgrade ke ReWear Plus",
    "Ubah paket",
  );
  await see("20 kredit AI");
  await visit("Beranda");
  await visit("Cari penjahit");
  await visit(/Jahit Bu Sari/);
  await see("Jahitan rapi");
  await tap("Pesan dengan penjahit ini");
  await page.getByRole("checkbox", { name: /Tukar 50 poin/ }).check();
  await tap("Bayar · Rp62.000", "Bayar simulasi");
  await visit("Semua pesanan");
  await tap("Berjalan");
  assert.equal(await page.locator(".order-row").count(), 8);
  await visit("Profil");
  await visit(/Eco-Points/);
  await see("150 poin");
  // Start a fresh session from the marketplace, including a detour via premium templates.
  await visit("Profil");
  await visit("Kembali ke pilihan peran");
  await tap("Reset", "Reset demo");
  await see("Data demo telah dipulihkan.");
  await visit(/Buyer/);
  await visit("Cari penjahit");
  await visit(/Rajut Maya/);
  await visit("Buat desain di Studio AI");
  await tap("Kemeja putih", /Bolero Mentari/);
  await tap(
    /Buka template/,
    "Konfirmasi simulasi",
    "Pakai di Studio AI",
    /Buat konsep/,
  );
  await visit("Lanjut ke Rajut Maya");
  await tap("Pesan dengan penjahit ini");
  await button("Bayar · Rp53.000").waitFor();
  assert.deepEqual(errors, []);
  console.log("Commerce journey OK");
} finally {
  await browser.close();
}
