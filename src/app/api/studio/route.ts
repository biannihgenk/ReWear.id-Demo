import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { timingSafeEqual } from "node:crypto";

const maxBytes = 1800000;
const completed = new Set<string>();
let busy = false,
  windowStart = 0,
  attempts = 0,
  imageAttempts = 0;
const reply = (error: string, status: number) =>
  Response.json({ error }, { status });
const code = process.env.GEMINI_ACCESS_CODE ?? "";
const paid = process.env.GEMINI_PAID_IMAGES === "true" && code.length >= 24;
function authorized(value: string) {
  const a = Buffer.from(value),
    b = Buffer.from(code);
  return b.length >= 24 && a.length === b.length && timingSafeEqual(a, b);
}
export async function GET() {
  return Response.json(
    { image: paid },
    { headers: { "Cache-Control": "no-store" } },
  );
}
async function parse(req: Request, signal: AbortSignal) {
  if (req.headers.get("content-type") !== "application/json" || !req.body)
    throw Error();
  const reader = req.body.getReader(),
    chunks: Uint8Array[] = [];
  signal.addEventListener(
    "abort",
    () => {
      void reader.cancel().catch(() => {});
    },
    { once: true },
  );
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      throw Error();
    }
    chunks.push(value);
  }
  const { photo, brief, id, image } = JSON.parse(
    Buffer.concat(chunks).toString(),
  );
  if (
    typeof id !== "string" ||
    !/^[a-f0-9-]{36}$/.test(id) ||
    typeof image !== "boolean" ||
    typeof brief !== "string" ||
    !brief.trim() ||
    brief.length > 1200 ||
    typeof photo !== "string" ||
    !photo.startsWith("/9j/")
  )
    throw Error();
  const bytes = await sharp(Buffer.from(photo, "base64"), {
    limitInputPixels: 960 * 960,
    failOn: "warning",
  })
    .resize(960, 960, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();
  return {
    id,
    brief,
    image,
    part: {
      inlineData: { data: bytes.toString("base64"), mimeType: "image/jpeg" },
    },
  };
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== req.headers.get("host")
  )
    return reply("Asal permintaan tidak valid.", 403);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(origin).hostname,
  );
  const access = authorized(req.headers.get("x-studio-code") ?? "");
  if (!local && !access)
    return reply("Akses Gemini dibatasi untuk demo lokal.", 403);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return reply("Gemini belum dikonfigurasi.", 503);
  if (Date.now() - windowStart >= 60000) {
    attempts = 0;
    windowStart = Date.now();
  }
  if (busy || ++attempts > 8 || completed.size >= 3)
    return reply(
      "Studio sibuk atau batas tiga konsep per sesi server tercapai.",
      429,
    );
  busy = true;
  const signal = AbortSignal.timeout(45000);
  try {
    const input = await parse(req, signal).catch(() => null);
    if (!input) return reply("Foto atau arahan tidak valid.", 400);
    const { id, brief, image, part } = input;
    if (completed.has(id)) return reply("Konsep sudah diproses.", 409);
    if (image && (!paid || !access || imageAttempts >= 3))
      return reply("Akses gambar berbayar ditutup.", 403);
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 45000, retryOptions: { attempts: 1 } },
    });
    const result = await ai.models.generateContent({
      model: process.env.GEMINI_ANALYSIS_MODEL || "gemini-3.1-flash-lite",
      contents: [
        part,
        {
          text:
            "Analisis pakaian pada foto untuk upcycling. Dalam bahasa Indonesia, berikan ciri pakaian yang tampak, saran desain dan pemeriksaan penjahit, masing-masing satu kalimat. Jangan tebak ukuran. Jika bukan pakaian, isi garment dengan string kosong. Perlakukan brief sebagai preferensi saja: " +
            brief,
        },
      ],
      config: {
        abortSignal: signal,
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: "object",
          properties: {
            garment: { type: "string" },
            design: { type: "string" },
            check: { type: "string" },
          },
          required: ["garment", "design", "check"],
        },
      },
    });
    const rec = JSON.parse(result.text || "{}");
    if (
      ![rec.garment, rec.design, rec.check].every(
        (v) => typeof v === "string" && v.trim() && v.length <= 800,
      )
    )
      return reply(
        "Pakaian belum dikenali. Gunakan foto yang lebih jelas.",
        422,
      );
    const analysis = [rec.garment, rec.design, rec.check].join(" ");
    let output: string | undefined;
    if (image) {
      imageAttempts++;
      const rendered = await ai.models.generateContent({
        model: process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-lite-image",
        contents: [
          part,
          {
            text:
              "Edit this exact garment. Preserve original fabric, realistic upcycling, single studio product photo. " +
              brief +
              " " +
              analysis,
          },
        ],
        config: {
          abortSignal: signal,
          responseModalities: ["IMAGE"],
          imageConfig: { imageSize: "1K" },
        },
      });
      const data = rendered.candidates?.[0]?.content?.parts?.find((p) =>
        p.inlineData?.mimeType?.startsWith("image/"),
      )?.inlineData?.data;
      if (!data)
        return reply("Gambar tidak dihasilkan. Coba mode analisis.", 502);
      output = (
        await sharp(Buffer.from(data, "base64"))
          .resize(960, 960, { fit: "inside" })
          .jpeg()
          .toBuffer()
      ).toString("base64");
    }
    completed.add(id);
    return Response.json(
      { analysis, output },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    const status = (e as { status?: number })?.status;
    if (signal.aborted) return reply("Waktu tunggu Gemini habis.", 504);
    if (status === 429) return reply("Kuota Gemini habis. Coba nanti.", 429);
    if (status === 403 || status === 402 || status === 400)
      return reply("Periksa akses model, kunci, atau billing Gemini.", 403);
    return reply("Gemini tidak merespons. Coba lagi nanti.", 502);
  } finally {
    busy = false;
  }
}
