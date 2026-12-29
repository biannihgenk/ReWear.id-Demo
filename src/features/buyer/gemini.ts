import type { Draft, Prediction } from "@/domain/buyer";
export async function predict(
  id: string,
  draft: Draft,
  title: string,
  image: boolean,
  code: string,
): Promise<Prediction> {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = draft.photos.length === 2 ? 480 : 960;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const cell = draft.photos.length === 1 ? 960 : 480;
  for (const [i, p] of draft.photos.entries()) {
    const file =
      typeof p.source === "string"
        ? await (await fetch("/buyer/" + p.source + ".webp")).blob()
        : p.source;
    const bitmap = await createImageBitmap(file);
    const scale = cell / Math.max(bitmap.width, bitmap.height),
      w = bitmap.width * scale,
      h = bitmap.height * scale;
    ctx.drawImage(
      bitmap,
      (i % 2) * cell + (cell - w) / 2,
      Math.floor(i / 2) * cell + (cell - h) / 2,
      w,
      h,
    );
    bitmap.close();
  }
  const photo = canvas.toDataURL("image/jpeg", 0.88).split(",")[1]!;
  const brief = [
    draft.photos.length + " foto, gunakan semua bahan",
    title,
    draft.target,
    draft.palette,
    draft.cut,
    draft.retain && "Pertahankan " + draft.retain,
    draft.style,
    draft.material,
    ...draft.changes,
    draft.finish,
    draft.note,
  ]
    .filter(Boolean)
    .join(" · ");
  const timer = new AbortController();
  const timeout = setTimeout(() => timer.abort(), 50000);
  try {
    const response = await fetch("/api/studio", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(image ? { "x-studio-code": code } : {}),
      },
      body: JSON.stringify({ id, photo, brief, image }),
      signal: timer.signal,
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || "Gemini belum tersedia.");
    if (
      typeof data.analysis !== "string" ||
      !data.analysis.trim() ||
      (image && !data.output)
    )
      throw Error("Hasil Gemini tidak lengkap.");
    if (!image) return { analysis: data.analysis, advice: data.advice };
    const source = new Blob(
      [Uint8Array.from(atob(data.output), (v) => v.charCodeAt(0))],
      { type: "image/jpeg" },
    );
    const bitmap = await createImageBitmap(source);
    bitmap.close();
    return {
      analysis: data.analysis,
      advice: data.advice,
      render: { name: "Konsep Gemini", source },
    };
  } catch (error) {
    if (timer.signal.aborted) throw Error("Waktu tunggu habis.");
    if (error instanceof TypeError || error instanceof SyntaxError)
      throw Error("Koneksi ke Studio terputus.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
export async function fingerprint(draft: Draft, engine: string) {
  const { photos, ...fields } = draft;
  const hashes = await Promise.all(
    photos.map(async (p) => {
      if (typeof p.source === "string") return p.source;
      if (!crypto.subtle)
        return crypto.getRandomValues(new Uint32Array(4)).join("-");
      return Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", await p.source.arrayBuffer()),
        ),
      ).join(".");
    }),
  );
  return JSON.stringify([
    engine,
    hashes,
    Object.entries(fields)
      .filter(
        ([k, v]) =>
          k !== "parent" && k !== "suggestion" && v != null && v !== "",
      )
      .sort(),
  ]);
}
