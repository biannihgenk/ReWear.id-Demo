import type { Draft, Prediction } from "@/domain/buyer";
export async function predict(
  id: string,
  draft: Draft,
  title: string,
  image: boolean,
  code: string,
): Promise<Prediction> {
  const source = draft.photos[0]?.source;
  if (!(source instanceof Blob))
    throw Error("Unggah foto pakaian sendiri sebagai foto pertama.");
  const photo = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]!);
    reader.onerror = () => reject(Error("Foto tidak terbaca."));
    reader.readAsDataURL(source);
  });
  const brief = [
    title,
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
    if (!image) return { analysis: data.analysis };
    const source = new Blob(
      [Uint8Array.from(atob(data.output), (v) => v.charCodeAt(0))],
      { type: "image/jpeg" },
    );
    const bitmap = await createImageBitmap(source);
    bitmap.close();
    return {
      analysis: data.analysis,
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
