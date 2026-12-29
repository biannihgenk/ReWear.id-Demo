import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
const live = process.argv.includes("--live-analysis");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    baseURL: "http://127.0.0.1:" + (process.env.PORT || 3000),
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(12000);
  let calls = 0;
  const button = (name) => p.getByRole("button", { name });
  const result = p.getByText("Ringkasan desain", { exact: true });
  const error = p.locator(".studio-action [role=alert]");
  if (!live)
    await p.route("**/api/studio", async (r) => {
      if (r.request().method() === "GET")
        return r.fulfill({ json: { image: true } });
      const body = r.request().postDataJSON();
      assert.ok(body.photo.startsWith("/9j/") && body.brief.includes("zaitun"));
      calls++;
      if (calls === 1)
        return r.fulfill({ status: 429, json: { error: "Kuota habis" } });
      if (calls === 2)
        return r.fulfill({
          status: 504,
          json: { error: "Waktu tunggu habis" },
        });
      if (calls === 3) return r.abort();
      return r.fulfill({
        json: {
          analysis: "Analisis uji",
          output: (await readFile("public/buyer/kawung.webp")).toString(
            "base64",
          ),
        },
      });
    });
  await p.goto("/buyer?view=studio");
  await p.locator("input[type=file]").setInputFiles("public/buyer/kemeja.webp");
  await button(/Hapus foto/)
    .first()
    .waitFor();
  await p.getByLabel("Potongan, warna").fill("Pendek, hijau zaitun");
  await button("Analisis Gemini").click();
  const submit = button(/Buat konsep/);
  if (!live) {
    for (const msg of ["Kuota", "Waktu", "Koneksi"]) {
      await submit.click();
      await error.filter({ hasText: msg }).waitFor();
      assert.equal(
        await p.getByLabel("Potongan, warna").inputValue(),
        "Pendek, hijau zaitun",
      );
    }
    await button("Gambar Gemini").click();
  }
  const response = p.waitForResponse(
    (r) => r.url().endsWith("/api/studio") && r.request().method() === "POST",
    { timeout: 55000 },
  );
  await submit.click();
  const status = (await response).status();
  console.log("POST status", status);
  await result.or(error).first().waitFor({ timeout: 55000 });
  if (await error.isVisible()) throw Error(await error.innerText());
  await p.getByText("Rekomendasi Gemini").waitFor();
  if (!live) {
    assert.equal(calls, 4);
    await p.getByText("Sesudah · Gemini").waitFor();
  }
  await button(/^Simpan /)
    .first()
    .click();
  await p.getByText("Disimpan ke koleksi").waitFor();
  await p.reload();
  await p.getByText("Rekomendasi Gemini").waitFor();
  await p
    .locator(".compare img")
    .last()
    .evaluate((i) => i.decode());
  await p.getByRole("link", { name: "Lihat penjahit lokal" }).click();
  await p.locator(".maker-row").first().click();
  await button("Pesan dengan penjahit ini").click();
  await button(/Bayar ·/).waitFor();
  console.log(
    live ? "LIVE analysis" : "Mock image and failure recovery",
    "save, reload, checkout OK",
  );
} finally {
  await browser.close();
}
