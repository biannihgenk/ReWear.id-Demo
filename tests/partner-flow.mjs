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
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const by = (role, name) =>
    page.getByRole(role, { name, exact: typeof name === "string" });
  const btn = (name) => by("button", name);
  const tap = async (...names) => {
    for (const name of names) await btn(name).click();
  };
  const visit = (name) => by("link", name).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  async function inspect(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() =>
      Promise.all([...document.images].map((i) => i.decode())),
    );
    for (const width of [320, 360, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
        name + " at " + width,
      );
      if (width === 390 || width === 320)
        await page.screenshot({
          path: ".smoke/partner-" + name + "-" + width + ".png",
          animations: "disabled",
        });
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await page.goto("/partner");
  await btn("Masuk portal mitra").waitFor();
  await inspect("login");
  await visit("Daftar jadi mitra");
  await tap("Mulai kurasi demo");
  await see("Tinjau standar kerja");
  assert.ok(await btn("Masuk ke dasbor mitra").isDisabled());
  await page.getByLabel(/Saya memahami/).check();
  await page.getByLabel(/Tambahkan dua pesanan/).check();
  await inspect("verify");
  await tap("Masuk ke dasbor mitra");
  await see("Pesanan masuk");
  await inspect("dashboard");
  await visit("Pesanan");
  await tap("Masuk");
  await inspect("incoming");
  await page.getByLabel("Cari pesanan").fill("xyz");
  await see("Tidak ada pesanan yang cocok.");
  await page.getByLabel("Cari pesanan").clear();
  await visit(/Jaket Crop Kawung/);
  await see("Detail pesanan");
  const detail = page.url();
  const id = new URL(detail).searchParams.get("id");
  await see("Rp58.500");
  await inspect("detail");
  await tap(
    "Terima & buka Tech-Pack",
    "Batal",
    "Terima & buka Tech-Pack",
    "Terima pesanan",
  );
  await see("Lebar datar");
  await inspect("tech");
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.locator(".p-pattern").isVisible());
  assert.ok(!(await page.locator(".dock").isVisible()));
  await page.emulateMedia({ media: "screen" });
  await visit("Catat penerimaan kain");
  await tap("Konfirmasi kain diterima", "Simpan status");
  await see("Hasil pemeriksaan");
  await inspect("check");
  assert.ok(await btn("Kirim ke pelanggan").isDisabled());
  async function check(type, note) {
    for (const box of await page.getByRole("checkbox").all()) await box.check();
    await page.getByLabel(type).check();
    await page.getByLabel("Catatan untuk pelanggan").fill(note);
    await tap(
      type.startsWith("Ajukan pembatalan")
        ? "Ajukan pembatalan"
        : "Kirim ke pelanggan",
      "Kirim hasil",
    );
  }
  await check("Ajukan penyesuaian pola", "Perkuat sisi kiri.");
  await see("Menunggu persetujuan pola");
  await page.waitForURL("**/partner?view=order*");
  await page.reload();
  await see("Menunggu persetujuan pola");
  assert.equal(await btn("Mulai pemotongan").count(), 0);
  await visit("Lanjut sebagai Buyer demo");
  await page.waitForURL("**/buyer?view=order*");
  assert.equal(new URL(page.url()).searchParams.get("id"), id);
  await see("Usulan penyesuaian · Perkuat sisi kiri.");
  await tap("Minta revisi");
  await page.getByLabel("Apa yang perlu diubah?").fill("Tambahkan lapisan.");
  await tap("Kirim revisi");
  await visit("Buka sebagai mitra demo");
  await visit("Buka Pre-Cutting Check");
  await see("Revisi pelanggan · Tambahkan lapisan.");
  await check("Kain kuat, pola aman", "Lapisan sudah ditambah.");
  await visit("Lanjut sebagai Buyer demo");
  await tap("Setujui pola", "Setujui pemotongan");
  await visit("Buka sebagai mitra demo");
  for (const label of [
    "Mulai pemotongan",
    "Mulai menjahit",
    "Mulai mengemas",
    "Tandai siap diserahkan",
    "Konfirmasi penyerahan",
  ])
    await tap(label, "Simpan status");
  await visit("Lanjut sebagai Buyer demo");
  await tap("Konfirmasi penerimaan", "Selesaikan pesanan");
  await see("Pesanan selesai");
  await page.goto(detail);
  await see("Pesanan selesai");
  await visit("Dompet");
  await see("Upah selesai · Simulasi");
  assert.equal(await page.locator(".p-cover h2").innerText(), "Rp58.500");
  await inspect("wallet");
  await visit("Pesanan");
  await tap("Dikerjakan");
  await visit(/Tote Denim Boro/);
  await tap("Konfirmasi kain diterima", "Simpan status");
  await see("Hasil pemeriksaan");
  await check("Ajukan pembatalan escrow", "Bahan terlalu tipis.");
  await visit("Lanjut sebagai Buyer demo");
  await tap("Setujui batal", "Batalkan pesanan");
  await see("Pesanan dibatalkan");
  await page.goto("/partner");
  await see("Tertahan · Rp0");
  await visit("Profil mitra");
  await btn("Keluar / ganti mitra").waitFor();
  await inspect("profile");
  await tap("Keluar / ganti mitra");
  await page.getByLabel("Pilih profil demo").selectOption("sari");
  await tap("Masuk portal mitra", "Masuk ke dasbor mitra");
  await see("Meja kerja masih kosong");
  await inspect("empty");
  await page.goto(detail);
  await see("Pesanan tidak tersedia untuk Jahit Bu Sari.");
  await page.goto("/buyer");
  await visit("Mulai Studio AI");
  await tap("Jaket denim", /Jaket Crop Kawung/, /Buat konsep/);
  await visit("Lihat penjahit lokal");
  await visit(/Jahit Bu Sari/);
  await tap("Pesan dengan penjahit ini", /Bayar ·/, "Bayar simulasi");
  await visit("Lacak pesanan");
  await see("Pembayaran diterima");
  const buyer = page.url();
  await page.goto("/partner");
  await visit(/Jaket Crop Kawung/);
  await see("Detail pesanan");
  assert.equal(
    new URL(page.url()).searchParams.get("id"),
    new URL(buyer).searchParams.get("id"),
  );
  await tap("Tolak");
  await inspect("reject");
  assert.ok(await btn("Tolak pesanan").isDisabled());
  await page.getByLabel("Alasan penolakan").fill("Kapasitas penuh.");
  await tap("Tolak pesanan");
  await see("Pesanan ditolak");
  await page.goto(buyer);
  await see("Pesanan ditolak");
  assert.deepEqual(errors, []);
  console.log("Partner, shared approval, production, refund and ownership OK");
} finally {
  await browser.close();
}
