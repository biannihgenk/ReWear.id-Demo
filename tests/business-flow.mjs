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

  await page.goto("/partner?view=login");
  await see("Studio Perca");
  await visit("Notifikasi");
  await tap("Tandai semua dibaca");
  await page.locator(".unread").first().waitFor({ state: "detached" });
  await page.reload();
  await btn("Tandai semua dibaca").waitFor();
  assert.ok(await btn("Tandai semua dibaca").isDisabled());
  await inspect("inbox");
  await visit("Beranda");
  await visit("Promosi");
  const before = await page
    .getByText(/^Hingga /)
    .first()
    .innerText();
  await see("Sponsor aktif");
  await inspect("growth");
  await tap("Aktifkan promosi", "Bayar promosi");
  await see("Promosi berhasil");
  await visit("Lihat promosi");
  const after = await page
    .getByText(/^Hingga /)
    .first()
    .innerText();
  assert.notEqual(before, after);
  await visit("Pratinjau marketplace Buyer");
  await see("Sponsor · Mitra pilihan");
  await inspect("market");
  await page.locator(".featured-studio").click();
  await see("Profil fiktif · Demo · Sponsor hingga " + after.slice(7));
  await visit("Profil");
  await visit("Fashion Maker");
  await visit("Dompet");
  await see("Rp468.500");
  const amount = page.getByLabel(/Jumlah penarikan/);
  await amount.fill("468501");
  assert.ok(await btn("Tarik saldo").isDisabled());
  await amount.fill("50000");
  await tap("Tarik saldo", "Konfirmasi penarikan");
  await see("Penarikan berhasil");
  await inspect("receipt");
  await visit("Lihat dompet");
  await see("Rp418.500");
  await tap("Escrow");
  await page.locator(".list a").first().click();
  await see("Detail transaksi");
  await see("Rp6.500");
  await see("Rp58.500");
  await inspect("transaction");
  await visit("Profil mitra");
  const toggle = page.getByRole("switch");
  await toggle.click();
  await see("Dijeda · Pesanan aktif tetap berjalan");
  const buyer = await context.newPage();
  buyer.setDefaultTimeout(6000);
  await buyer.goto("/buyer?view=maker&id=perca");
  await buyer.getByText("Studio Perca", { exact: true }).first().waitFor();
  assert.equal(
    await buyer
      .getByRole("button", { name: "Pesan dengan penjahit ini" })
      .count(),
    0,
  );
  await toggle.click();
  await buyer
    .getByRole("button", { name: "Pesan dengan penjahit ini" })
    .waitFor();
  await visit("Edit profil");
  await page.getByLabel("Tentang usaha").fill("Ahli upcycle denim di Klojen.");
  await inspect("settings");
  await tap("Simpan profil");
  await buyer.getByText("Ahli upcycle denim di Klojen.").waitFor();
  await visit("Tambah karya");
  await page.getByLabel("Sebelum").setInputFiles("public/buyer/jeans.webp");
  await page.getByLabel("Sesudah").setInputFiles("public/buyer/boro.webp");
  await page.getByLabel("Judul karya").fill("Tas jelujur");
  await page
    .getByLabel("Cerita transformasi")
    .fill("Dibuat dari dua pasang jeans.");
  await inspect("upload");
  await tap("Terbitkan karya");
  await see("Tas jelujur");
  await buyer.reload();
  await buyer.getByText("Tas jelujur").first().waitFor();
  await visit("Edit karya ini");
  await page.getByLabel("Judul karya").fill("Tas Nila");
  await tap("Terbitkan karya");
  await buyer.getByText("Tas Nila").first().waitFor();
  await visit("Edit karya ini");
  await tap("Hapus karya", "Ya, hapus");
  await buyer.getByText("Tas Nila").first().waitFor({ state: "detached" });
  await visit("Beranda");
  await visit("Tiket · 1");
  await page.locator(".b-ticket summary").first().click();
  await inspect("ticket");
  for (const action of [
    "Kirim respons",
    "Mulai penanganan",
    "Ajukan penyelesaian",
  ]) {
    await btn(action).waitFor();
    await page
      .getByLabel("Respons mitra")
      .fill("Kelim disesuaikan sesuai ukuran.");
    await tap(action);
  }
  await visit("Lanjut sebagai Buyer demo");
  await tap("Konfirmasi selesai");
  await page
    .locator(".b-ticket summary")
    .filter({ hasText: "Ditutup" })
    .waitFor();
  await page.getByLabel(/Ajukan garansi/).check();
  await page
    .getByLabel("Jelaskan kendalamu")
    .fill("Bagian manset masih longgar.");
  await page.getByLabel(/Bukti foto/).setInputFiles("public/buyer/botani.webp");
  await page.locator(".b-picker img").waitFor();
  await tap("Simpan tiket demo");
  await see("Tiket tersimpan");
  await visit("Profil");
  await visit("Fashion Maker");
  await visit("Tiket · 1");
  await page.locator(".b-ticket summary").first().click();
  await see("Bagian manset masih longgar.");
  await page.locator(".b-ticket").first().locator("img").waitFor();
  await page.goto("/demo");
  await tap("Reset", "Reset demo");
  await see("Data demo telah dipulihkan.");
  await buyer
    .getByText("Ahli upcycle denim di Klojen.")
    .waitFor({ state: "detached" });
  await page.goto("/partner");
  await see("Rp493.500");
  await page.reload();
  await see("Tiket · 1");
  await visit("Pesanan");
  await see("18 pesanan · Terbaru dahulu · Nilai upah bersih");
  assert.equal(await page.locator(".p-row").count(), 18);
  assert.deepEqual(errors, []);
  console.log(
    "Wallet, campaigns, portfolio, cross-tab updates, warranty & reset OK",
  );
} finally {
  await browser.close();
}
