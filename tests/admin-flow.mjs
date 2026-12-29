import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:" + (process.env.PORT || 3000),
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  const errors = [];
  context.on("page", (p) => {
    p.setDefaultTimeout(8500);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.location().url + " " + m.text());
    });
  });
  const page = await context.newPage(),
    buyer = await context.newPage(),
    maker = await context.newPage();
  const by = (p, role, name) =>
    p.getByRole(role, { name, exact: typeof name === "string" });
  const tap = (name, p = page) => by(p, "button", name).click();
  const visit = (name, p = page) => by(p, "link", name).first().click();
  const see = (name, p = page) =>
    p
      .getByText(name, { exact: typeof name === "string" })
      .filter({ visible: true })
      .first()
      .waitFor();
  const admin = async (view) => {
    await page.goto("/admin?view=" + view);
    await page.locator(".adm-heading").waitFor();
  };
  async function action(name, reason) {
    await tap(name);
    const d = page.getByRole("dialog");
    await d.waitFor();
    if (reason) await d.getByLabel("Alasan atau catatan").fill(reason);
    await d.getByText("Konfirmasi", { exact: true }).click();
    await d.waitFor({ state: "hidden" });
  }
  const amount = async (key) =>
    Number(
      (
        await page
          .locator(".adm-split a")
          .filter({ hasText: key })
          .locator("strong")
          .innerText()
      ).replace(/\D/g, ""),
    );
  await page.goto("/demo");
  await visit(/Administrator/);
  await see("Ringkasan bisnis");
  const period = page.getByLabel("Periode", { exact: true });
  await period.selectOption("7");
  const counts = page.locator(".adm-kpis strong");
  assert.ok(Number(await counts.nth(2).innerText()) < 24);
  await period.selectOption("0");
  await see("24");
  assert.equal(await counts.nth(2).innerText(), "24");
  const base = [
    await amount("Template"),
    await amount("Langganan"),
    await amount("Promosi"),
  ];
  await page.getByLabel("Jenis tren").selectOption("income");
  const download = page.waitForEvent("download");
  await tap("Ekspor CSV");
  const csv = await readFile(await (await download).path(), "utf8");
  assert.ok(csv.includes("PAY-demo0104") && csv.includes("FEE-demo0111"));
  await tap("Ciutkan atau perluas menu");
  assert.ok(await page.locator(".compact").isVisible());
  await tap("Ciutkan atau perluas menu");
  await page.keyboard.press("Control+k");
  await page.getByLabel("Cari di seluruh platform").fill("RW-105");
  await page.locator("dialog[open] a").first().click();
  await see("RW-105 · Tote Denim Boro");
  await page
    .locator("summary")
    .filter({ hasText: "AI Digital Tech-Pack" })
    .click();
  await see("Lebar datar");
  await action("Tandai pesanan", "Periksa pola tote");
  await admin("orders&status=flag");
  await see("1 pesanan");
  await page.getByLabel("Status pesanan").selectOption("");
  await page.getByLabel("Urutan").selectOption("highest");
  await page.getByLabel("Cari ID atau desain").fill("RW-106");
  await see("Rompi Arang");
  await page.getByLabel("Cari ID atau desain").fill("not a job");
  await see("Belum ada data untuk pilihan ini.");
  console.log("Range, CSV, chart, search, flags and order details OK");
  await buyer.goto("/buyer?view=makers");
  await buyer.locator(".featured-studio").waitFor();
  assert.equal(await buyer.getByText("Jas Budi").count(), 0);
  await admin("makers&status=pending");
  await visit("Jas Budi");
  assert.ok(await by(page, "button", "Setujui mitra").isDisabled());
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await action("Setujui mitra");
  await see("Jas Budi", buyer);
  await admin("promotions&id=promo-awal");
  await action("Jeda promosi", "Tinjau materi");
  await buyer.locator(".featured-studio").waitFor({ state: "detached" });
  await action("Lanjutkan promosi", "Materi sesuai");
  await buyer.locator(".featured-studio").waitFor();
  await buyer.goto("/buyer");
  await see("9 kredit", buyer);
  await admin("buyers");
  await visit("Nara");
  await page.getByLabel("Perubahan kredit").fill("-100");
  assert.ok(await by(page, "button", "Sesuaikan kredit").isDisabled());
  await page.getByLabel("Perubahan kredit").fill("3");
  await action("Sesuaikan kredit", "Kredit layanan");
  await see("12 kredit", buyer);
  await action("Jeda akun", "Pemeriksaan akun");
  await see(/Akun dijeda/, buyer);
  await action("Aktifkan akun", "Akun valid");
  await buyer.getByText(/Akun dijeda/).waitFor({ state: "detached" });
  console.log("Curation, market visibility, credits and pause OK");
  await admin("templates");
  await visit("Tambah template");
  await page.getByLabel("Judul template").fill("Jaket Cempaka");
  await page.getByLabel("Petunjuk desain").fill("Tambahkan kerah kontras.");
  await page.getByLabel(/Harga \(Rp\)/).fill("12000");
  await page
    .locator('input[type="file"]')
    .setInputFiles("public/buyer/kawung.webp");
  await page.locator(".b-picker img").waitFor();
  await action("Terbitkan template");
  await see("Jaket Cempaka");
  await buyer.goto("/buyer?view=discover");
  await visit(/Jaket Cempaka/, buyer);
  await tap(/Buka template/, buyer);
  await tap("Konfirmasi simulasi", buyer);
  await see(/Premium terbuka/, buyer);
  await visit(/Jaket Cempaka/);
  await see("Edit template");
  await see(/1 pembelian/);
  await action("Tarik dari katalog");
  await see("Jaket Cempaka");
  await buyer.reload();
  await tap("Pakai di Studio AI", buyer);
  await tap("Jaket denim", buyer);
  await tap(/Buat konsep/, buyer);
  await see("Jaket Cempaka", buyer);
  await buyer.goto("/buyer?view=credits");
  await tap("Aktifkan Ultra", buyer);
  await tap("Ubah paket", buyer);
  await see("ReWear Ultra", buyer);
  await maker.goto("/partner?view=growth");
  await tap("Aktifkan promosi", maker);
  await tap("Bayar promosi", maker);
  await see("Promosi berhasil", maker);
  await admin("overview");
  await period.selectOption("0");
  assert.equal(await amount("Template"), base[0] + 12000);
  assert.equal(await amount("Langganan"), base[1] + 50000);
  assert.equal(await amount("Promosi"), base[2] + 25000);
  console.log(
    "Template upload, purchase, withdrawal with retained access, Ultra, promotion totals OK",
  );
  await buyer.goto("/buyer?view=help&id=demo0111");
  await maker.goto("/partner?view=tickets&id=ticket-111");
  await admin("quality&id=ticket-111");
  await action("Minta informasi", "Verifikasi panjang lengan");
  await see("Verifikasi panjang lengan", buyer);
  await see("Verifikasi panjang lengan", maker);
  await buyer.getByLabel("Informasi tambahan").fill("Selisih tiga sentimeter.");
  await tap("Jawab Admin", buyer);
  await see("Selisih tiga sentimeter.");
  await action("Ajukan solusi", "Jahit ulang manset");
  await see(/Admin · Jahit ulang manset/, buyer);
  await see(/Admin · Jahit ulang manset/, maker);
  await action("Tutup tiket", "Dikonfirmasi kedua pihak");
  await see(/Ditutup/, maker);
  await see(/Ditutup/, buyer);
  await visit("Buka notifikasi");
  await tap("Tandai semua dibaca");
  await see("0 belum dibaca");
  await page.reload();
  await see("0 belum dibaca");
  await visit(/Buka pengaturan administrator/);
  await see("Dikonfirmasi kedua pihak");
  await tap("Reset");
  await tap("Reset demo");
  await see("Data demo telah dipulihkan.");
  await see("Tindakan Admin akan tercatat di sini.");
  await admin("overview");
  await period.selectOption("0");
  assert.equal(await amount("Template"), base[0]);
  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      0,
    );
    if (width < 1088) {
      await tap("Buka menu");
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Quality, notifications, audit, reset, keyboard and responsive OK",
  );
} finally {
  await browser.close();
}
