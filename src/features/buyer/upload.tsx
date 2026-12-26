import { useRef, useState } from "react";
import { photoLimit, type Photo } from "@/domain/buyer";
import { samples } from "@/data/catalog";
import { Art, PhotoView } from "./shared";
import { Camera, X, Plus } from "./icons";
import { useBuyer } from "./state";

export async function decode(file: File): Promise<Photo> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error("Pilih JPG, PNG, atau WebP hingga 8 MB per foto.");
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Gagal membaca foto.");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const source = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("Foto tidak terbaca."))),
      "image/jpeg",
      0.87,
    ),
  );
  return { name: "Pakaian unggahan", source };
}
export function Upload({
  busy,
  onBusy,
}: {
  busy: boolean;
  onBusy: (value: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const { state, update } = useBuyer();
  const photos = state.draft.photos;
  function modify(edit: (photos: Photo[]) => Photo[]) {
    setError("");
    return update((s) => ({
      ...s,
      draft: { ...s.draft, photos: edit(s.draft.photos).slice(0, photoLimit) },
    }));
  }
  async function add(files: File[]) {
    if (!files.length) return;
    if (photos.length + files.length > photoLimit) {
      setError(`Maksimal ${photoLimit} foto. Hapus dulu salah satu foto.`);
      return;
    }
    onBusy(true);
    setError("");
    try {
      const additions: Photo[] = [];
      for (const file of files) additions.push(await decode(file));
      await modify((current) => [...current, ...additions]);
    } catch (err) {
      setError(
        err instanceof Error && !(err instanceof DOMException)
          ? err.message
          : "Foto rusak atau tidak bisa dibaca. Coba foto lain.",
      );
    } finally {
      onBusy(false);
    }
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void add(files);
        }}
      />
      {photos.length > 0 && (
        <div className="uploads">
          {photos.map((p, i) => (
            <div key={i}>
              <PhotoView photo={p} />
              <button
                aria-label={`Hapus foto ${i + 1}`}
                onClick={() =>
                  modify((list) => list.filter((_, index) => index !== i))
                }
              >
                <X weight="bold" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
      {photos.length < photoLimit && (
        <button
          className={photos.length ? "add-more" : "upload"}
          onClick={() => input.current?.click()}
          disabled={busy}
        >
          {photos.length ? (
            <Plus aria-hidden />
          ) : (
            <Camera size={32} weight="duotone" aria-hidden />
          )}
          {busy
            ? "Menyiapkan foto…"
            : photos.length
              ? "Tambah foto"
              : "Unggah foto pakaian"}
          {!photos.length && (
            <span>Hingga 4 foto · JPG, PNG, WebP · 8 MB per foto</span>
          )}
        </button>
      )}
      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}
      <p className="hint">Atau pilih pakaian contoh</p>
      <div className="swatches">
        {samples.map((sample) => {
          const active = photos.some((p) => p.source === sample.id);
          return (
            <button
              key={sample.id}
              aria-pressed={active}
              disabled={!active && photos.length >= photoLimit}
              onClick={() =>
                modify((list) =>
                  active
                    ? list.filter((p) => p.source !== sample.id)
                    : [...list, { source: sample.id, name: sample.label }],
                )
              }
            >
              <Art id={sample.id} />
              {sample.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
