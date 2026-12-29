import { readFile } from "node:fs/promises";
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
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.location().url + " " + m.text());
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

  await page.goto("/demo");
  await page.locator('a[href="/partner"]').first().click();
  await see("Pesanan masuk");
  await inspect("dashboard");
  await visit("Pesanan");
  const search = page.getByLabel("Cari pesanan");
  await search.fill("xyz");
  await see("Tidak ada pesanan yang cocok.");
  await search.fill("RW-106");
  await page.locator(".p-row").click();
  for (const action of [
    "Mulai mengemas",
    "Tandai siap diserahkan",
    "Konfirmasi penyerahan",
  ])
    await tap(action, "Simpan status");
  await visit("Lanjut sebagai Buyer demo");
  await tap("Konfirmasi penerimaan", "Selesaikan pesanan");
  await see("Pesanan selesai");
  await visit("Profil");
  await visit("Fashion Maker");
  await see("Rp552.000");
  const admin = await context.newPage();
  admin.setDefaultTimeout(8000);
  await admin.goto("/admin");
  const metrics = admin.locator(".adm-kpis strong");
  const money = async () =>
    Promise.all(
      [0, 1, 2, 3].map(async (i) =>
        Number((await metrics.nth(i).innerText()).replace(/\D/g, "")),
      ),
    );
  const start = await money();
  await visit("Buyer");
  await page.route("**/api/studio", async (route) =>
    route.fulfill({
      json:
        route.request().method() === "GET"
          ? { image: true }
          : {
              analysis: "Rekomendasi uji lintas peran",
              output: (await readFile("public/buyer/kawung.webp")).toString(
                "base64",
              ),
            },
    }),
  );
  await visit("Mulai Studio AI");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/buyer/jaket.webp");
  await btn(/Hapus foto/)
    .first()
    .waitFor();
  await tap(/Jaket Crop Kawung/, "Gambar Gemini", /Buat konsep/);
  await see("Rekomendasi Gemini");
  await page.reload();
  await see("Sesudah · Gemini ↗");
  await visit("Lihat penjahit lokal");
  const recommended = page
    .locator(".maker-row")
    .filter({ hasText: "Studio Perca" });
  await recommended.getByText("Studio Perca").waitFor();
  await recommended.click();
  await tap("Pesan dengan penjahit ini", /Bayar ·/, "Bayar simulasi");
  await visit("Lacak pesanan");
  await see("Pembayaran diterima");
  const id = new URL(page.url()).searchParams.get("id");
  assert.ok(id);
  await admin
    .locator(".adm-scroll")
    .getByText("RW-" + id.slice(0, 8).toUpperCase())
    .click();
  await admin
    .getByText("Pembayaran diterima", { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
  await admin.locator(".adm-facts").getByText("Ditahan").waitFor();
  await admin.getByText("Konsep Gemini").first().waitFor();
  const customer = await context.newPage();
  await customer.goto(page.url());
  await customer.locator("summary").filter({ hasText: "Chat pesanan" }).click();
  await customer.getByLabel("Pesan chat").fill("Pertahankan kerah");
  await customer.getByRole("button", { name: "Kirim pesan" }).click();
  await visit("Lanjut di Studio Perca");
  await page
    .getByText(/1 baru/)
    .first()
    .waitFor();
  await page.locator("summary").filter({ hasText: "Chat pesanan" }).click();
  await page
    .getByText(/Pertahankan kerah/)
    .first()
    .waitFor();
  await page.getByLabel("Pesan chat").fill("Siap, kerah tetap asli");
  await tap("Kirim pesan");
  await customer
    .getByText(/Siap, kerah tetap asli/)
    .first()
    .waitFor();
  await customer.close();
  await admin.reload();
  await admin.locator("summary").filter({ hasText: "Chat pesanan" }).click();
  await admin
    .getByText(/Siap, kerah tetap asli/)
    .first()
    .waitFor();
  console.log("Two-way chat and admin persistence OK");
  await see("Detail pesanan");
  await see("Konsep Gemini");
  assert.equal(new URL(page.url()).searchParams.get("id"), id);
  await visit("Beranda");
  await page
    .locator(".p-row")
    .filter({ hasText: id.slice(0, 8).toUpperCase() })
    .click();
  await see("Rp58.500");
  await inspect("detail");
  await tap(
    "Terima & buka Tech-Pack",
    "Batal",
    "Terima & buka Tech-Pack",
    "Terima pesanan",
  );
  await see("Lebar datar");
  await admin
    .locator(".adm-timeline")
    .getByText("Desain layak dikerjakan")
    .waitFor();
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
  await visit("Lanjut di Studio Perca");
  await visit("Buka Pre-Cutting Check");
  await see("Revisi pelanggan · Tambahkan lapisan.");
  await check("Kain kuat, pola aman", "Lapisan sudah ditambah.");
  await visit("Lanjut sebagai Buyer demo");
  await tap("Setujui pola", "Setujui pemotongan");
  await admin.locator(".adm-timeline").getByText("Pola disetujui").waitFor();
  await visit("Lanjut di Studio Perca");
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

  await tap("5 bintang");
  await page.getByLabel("Ulasan penjahit").fill("Rapi sampai ke lapisan dalam");
  await tap("Simpan ulasan");
  await see("Ulasanmu · 5/5");
  await admin
    .locator("main")
    .getByText(/Rapi sampai ke lapisan/)
    .waitFor();
  await admin.locator(".adm-timeline").getByText("Proses jahit").waitFor();
  await admin.locator(".adm-facts").getByText("Dilepas").waitFor();
  for (const v of ["Rp6.500", "Rp58.500", "50"])
    await admin
      .locator(".adm-facts dd")
      .getByText(v, { exact: true })
      .waitFor();
  await admin.goto("/admin");
  assert.deepEqual(
    await money(),
    start.map((n, i) => n + [77000, 6500, 1, 58500][i]),
  );
  console.log(
    "Live 3-role timeline, escrow, GMV, commission, earnings, points and review OK",
  );
  await visit("Profil");
  await visit("Fashion Maker");
  await visit("Dompet");
  await see("Rp610.500");
  await inspect("wallet");
  await visit("Profil mitra");
  await inspect("profile");
  await visit("Ulasan pelanggan");
  await see("Rapi sampai ke lapisan dalam");
  await page.getByText("Balas ulasan").first().click();
  await page.getByLabel("Balasan").first().fill("Terima kasih, Nara!");
  await btn("Kirim balasan").first().click();
  await see("Balasan mitra · Terima kasih, Nara!");
  await inspect("reviews");
  await visit("Pesanan");
  await tap("Dikerjakan");
  await page.locator(".p-row").filter({ hasText: "RW-107" }).click();
  await tap("Konfirmasi kain diterima", "Simpan status");
  await see("Hasil pemeriksaan");
  await check("Ajukan pembatalan escrow", "Bahan terlalu tipis.");
  await visit("Lanjut sebagai Buyer demo");
  await tap("Setujui batal", "Batalkan pesanan");
  await see("Pesanan dibatalkan");

  await visit("Profil");
  await visit("Fashion Maker");
  await page.locator(".p-row").filter({ hasText: "RW-104" }).click();
  await tap("Tolak");
  await inspect("reject");
  assert.ok(await btn("Tolak pesanan").isDisabled());
  await page.getByLabel("Alasan penolakan").fill("Kapasitas penuh.");
  await tap("Tolak pesanan");
  await see("Pesanan ditolak");
  await visit("Profil mitra");
  await visit("Lihat di Buyer");
  await see("Balasan mitra · Terima kasih, Nara!");
  await page.goto("/buyer?view=order&id=demo0104");
  await see("Pesanan ditolak");
  assert.deepEqual(errors, []);
  console.log("Partner, shared approval, production, refund and ownership OK");
} finally {
  await browser.close();
}
