import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const live = process.argv.includes("--live-samples");
try {
  const p = await browser.newPage({
    baseURL: "http://127.0.0.1:" + (process.env.PORT || 3000),
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (name) =>
    p.getByRole("button", { name, exact: typeof name === "string" }).click();
  const go = (name) =>
    p.getByRole("link", { name, exact: typeof name === "string" }).click();
  const see = (name) =>
    p
      .getByText(name, { exact: typeof name === "string" })
      .filter({ visible: true })
      .first()
      .waitFor();
  async function inspect(name) {
    await p.evaluate(() => document.fonts.ready);
    for (const width of [320, 360, 768, 1280, 390]) {
      await p.setViewportSize({ width, height: 844 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " " + width,
      );
    }
    await p.evaluate(() =>
      Promise.all(
        [...document.images]
          .filter(
            (i) =>
              i.getBoundingClientRect().width > 0 &&
              i.getBoundingClientRect().top < innerHeight,
          )
          .map((i) => {
            i.loading = "eager";
            return i.decode();
          }),
      ),
    );
    await p.screenshot({
      path: ".smoke/atelier-" + name + ".png",
      animations: "disabled",
    });
  }
  let requests = 0;
  p.on("request", (r) => {
    if (r.url().endsWith("/api/studio") && r.method() === "POST") requests++;
  });
  await p.goto("/buyer?view=studio");
  await see("Coba pakaian contoh");
  if (live || process.argv.includes("--cache")) {
    if (!live)
      await p.route("**/api/studio", (r) =>
        r.fulfill({
          json:
            r.request().method() === "GET"
              ? { image: false }
              : { analysis: "Test cache" },
        }),
      );

    await tap(/Gabungkan dua/);
    await see("Atur foto 2");
    await inspect("multi");
    assert.ok(
      await p.evaluate(
        () =>
          document
            .querySelector(".studio-action button")
            .getBoundingClientRect().bottom <=
          document.querySelector(".dock").getBoundingClientRect().top,
      ),
    );
    await tap("Atur foto 2");
    await tap("Jadikan pertama");
    await tap("Atur foto 2");
    await tap("Jadikan pertama");
    await p
      .getByLabel("Arahan tambahan")
      .fill(
        "Gunakan badan jaket dengan saku dan bahu dari batik, jaga kancing asli.",
      );
    await tap("Indigo");
    await tap("Analisis Gemini");
    await tap(/Buat konsep/);
    await p
      .locator(".rw-story,.studio-action [role=alert]")
      .first()
      .waitFor({ timeout: 55000 });
    const error = p.locator(".studio-action [role=alert]");
    if (await error.count()) throw Error(await error.innerText());
    await see("Rekomendasi Gemini");
    await inspect("gemini");
    console.log(live ? "Live analysis" : "Mock analysis");
    await tap("Ubah desain");
    await tap("Analisis Gemini");
    await tap(/Buat konsep/);
    await see("Rekomendasi Gemini");
    assert.equal(requests, 1);
    console.log("Cache OK");
  } else {
    await inspect("studio");
    await p.locator("input[type=file]").setInputFiles({
      name: "Screenshot.png",
      mimeType: "image/png",
      buffer: await readFile(".smoke/atelier-studio.png"),
    });
    await see(/Pilih foto pakaian asli/);
    await p.locator("#examples summary").click();
    await p
      .locator("#examples")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await inspect("examples");
    await tap("Buka contoh Tote Denim Boro");
    await see("Ringkasan desain");
    await inspect("result");
    await tap("Duplikat");
    await see(/Bandingkan versi/);
    await p.reload();
    await see(/Bandingkan versi/);
    await p.getByText("Digital Tech-Pack & unduhan").click();
    await see("Lebar datar");
    await p
      .getByText("Skema konseptual", { exact: false })
      .first()
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await inspect("pack");
    const download = p.waitForEvent("download");
    await tap("Unduh Tech-Pack");
    const html = await readFile(await (await download).path(), "utf8");
    assert.ok(
      html.includes("data:image/") &&
        html.includes("Panel") &&
        !html.includes("blob:"),
    );
    await go(/Konsultasikan dengan/);
    async function message(text) {
      await p.getByLabel("Pesan konsultasi").fill(text);
      await tap("Kirim pesan");
      await see(new RegExp(text));
    }
    await p
      .getByLabel("Foto percakapan")
      .setInputFiles("public/buyer/jeans.webp");
    await p.getByRole("button", { name: "Hapus lampiran" }).waitFor();
    await message("Perkuat alas tas");
    await go("Lihat sisi Studio Perca");
    await p.waitForURL("**/partner?view=consult*");
    await see("Nara · Konsultasi");
    await tap("Perbesar Foto konsultasi");
    await tap("Tutup foto");
    await message("Saya lapisi dua kali");
    await go("Lihat sisi Buyer");
    await p.waitForURL("**/buyer?view=consult*");
    await go("Lanjutkan pemesanan");
    await tap("Pesan dengan penjahit ini");
    await tap(/Bayar ·/);
    await tap("Bayar simulasi");
    await go("Lacak pesanan");
    await p
      .getByText(/Chat pesanan/)
      .first()
      .click();
    await see(/Saya lapisi dua kali/);
    await tap("Perbesar Foto konsultasi");
    await tap("Tutup foto");
    await go("Lanjut di Studio Perca");
    await tap("Terima & buka Tech-Pack");
    await tap("Terima pesanan");
    await p.getByText("Koreksi spesifikasi").click();
    await p.getByLabel("Lebar datar (cm)").fill("41");
    await p.getByLabel("Koreksi bahan").fill("Alas dua lapis");
    await tap("Simpan versi baru");
    await see("41 cm");
    await p.reload();
    await see("41 cm");
    await go("Catat penerimaan kain");
    await tap("Konfirmasi kain diterima");
    await tap("Simpan status");
    await see("Hasil pemeriksaan");
    for (const box of await p.getByRole("checkbox").all()) await box.check();
    await p.getByLabel("Kain kuat, pola aman").check();
    await p
      .getByLabel("Catatan untuk pelanggan")
      .fill("Siap memakai alas ganda");
    await tap("Kirim ke pelanggan");
    await tap("Kirim hasil");
    await go("Lanjut sebagai Buyer demo");
    await see(/Spesifikasi v2 · 41/);
    await tap("Setujui pola");
    await tap("Setujui pemotongan");
    await see("Pola disetujui");
    assert.equal(requests, 0);
    console.log(
      "Ready design, versions, download, consult, checkout, revision, approval, zero API calls OK",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
