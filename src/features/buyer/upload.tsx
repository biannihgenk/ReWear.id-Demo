import { newId } from "@/domain/id";
import { useRef, useState } from "react";
import { photoLimit, type Photo } from "@/domain/buyer";
import { Samples, Examples } from "./sources";
import { PhotoView } from "./shared";
import { Camera, X, Plus } from "./icons";
import { useBuyer } from "./state";

export async function decode(file: File): Promise<Photo> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error("Pilih JPG, PNG, atau WebP hingga 8 MB per foto.");
  const bitmap = await createImageBitmap(file);
  if (bitmap.width < 120 || bitmap.height < 120) {
    bitmap.close();
    throw Error("Resolusi terlalu kecil. Gunakan foto yang lebih jelas.");
  }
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
  return { name: "Pakaian unggahan", source, key: newId() };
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
  const replace = useRef<number | null>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  function pick(index: number | null, camera = false) {
    const el = input.current!;
    replace.current = index;
    el.multiple = index === null && !camera;
    if (camera) el.setAttribute("capture", "environment");
    else el.removeAttribute("capture");
    el.click();
  }
  const photos = state.draft.photos;
  function modify(edit: (photos: Photo[]) => Photo[]) {
    setError("");
    return update((s) => ({
      ...s,
      draft: { ...s.draft, photos: edit(s.draft.photos).slice(0, photoLimit) },
    }));
  }
  async function add(files: File[]) {
    const index = replace.current;
    replace.current = null;
    if (!files.length) return;
    if (index === null && photos.length + files.length > photoLimit) {
      setError(`Maksimal ${photoLimit} foto. Hapus dulu salah satu foto.`);
      return;
    }
    onBusy(true);
    setError("");
    try {
      const additions: Photo[] = [];
      for (const file of files) {
        if (/screenshot|screen shot|tangkapan layar/i.test(file.name))
          throw Error("Pilih foto pakaian asli, bukan tangkapan layar.");
        additions.push(await decode(file));
      }
      await modify((current) =>
        index === null
          ? [...current, ...additions]
          : current.map((p, i) => (i === index ? additions[0]! : p)),
      );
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
          onClick={() => pick(null)}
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
      <div className="rw-upload-tools" data-selected={!!photos.length}>
        <p className="hint">
          Foto depan dan belakang di tempat terang, tanpa wajah atau dokumen.
        </p>
        <div className="chips wrap">
          {photos.length < 4 && (
            <button onClick={() => pick(null, true)}>Buka kamera</button>
          )}
          {photos.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setActive(i);
                preview.current?.showModal();
              }}
            >
              Atur foto {i + 1}
            </button>
          ))}
        </div>
      </div>
      <dialog className="rw-dialog" ref={preview}>
        {photos[active] && <PhotoView photo={photos[active]} />}
        <div className="chips wrap">
          <button
            onClick={() => {
              preview.current?.close();
              pick(active);
            }}
          >
            Ganti foto
          </button>
          {active > 0 && (
            <button
              onClick={() => {
                void modify((list) => [
                  list[active]!,
                  ...list.filter((_, i) => i !== active),
                ]);
                preview.current?.close();
              }}
            >
              Jadikan pertama
            </button>
          )}
          <button onClick={() => preview.current?.close()}>Tutup</button>
        </div>
      </dialog>
      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}
      <Samples clearError={() => setError("")} />
      <Examples />
    </>
  );
}
