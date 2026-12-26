import Link from "next/link";
import { useEffect, useState } from "react";
import { publicMaker, business } from "@/domain/business";
import type { Photo } from "@/domain/buyer";
import { useCommerce } from "../commerce/common";
import { PhotoView } from "../buyer/shared";
import { decode } from "../buyer/upload";
import { path } from "../partner/shared";
import { Camera, CaretRight } from "../buyer/icons";
export function useStudio() {
  const { c } = useCommerce();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  return publicMaker(c, now);
}
export function Picker({
  label,
  photo,
  onChange,
}: {
  label: string;
  photo?: Photo;
  onChange: (p: Photo) => void;
}) {
  const [message, setMessage] = useState("");
  return (
    <div>
      <label className="b-picker">
        {photo && <PhotoView photo={photo} />}
        <span>
          <Camera aria-hidden size={19} />
          {label}
        </span>
        <input
          aria-label={label}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setMessage("Memproses…");
            try {
              const next = await decode(file);
              onChange({ ...next, name: label });
              setMessage("");
            } catch {
              setMessage("Gunakan JPG, PNG atau WebP hingga 8 MB.");
            }
          }}
        />
      </label>
      {message && (
        <p className="micro" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
export function Gallery({ edit = false }: { edit?: boolean }) {
  const { c } = useCommerce();
  const { works } = business(c);
  const [id, choose] = useState("");
  const work = works.find((w) => w.id === id) ?? works[0];
  if (!work) return <p className="hint">Belum ada karya yang diterbitkan.</p>;
  return (
    <>
      <div className="compare">
        <figure>
          <PhotoView photo={work.before} />
          <figcaption>Sebelum</figcaption>
        </figure>
        <figure>
          <PhotoView photo={work.after} />
          <figcaption>Sesudah</figcaption>
        </figure>
      </div>
      <div className="b-work">
        <small>{work.category}</small>
        <h3>{work.title}</h3>
        <p>{work.story}</p>
      </div>
      <div className="rail b-thumbs">
        {works.map((w) => (
          <button
            key={w.id}
            aria-pressed={work.id === w.id}
            onClick={() => choose(w.id)}
          >
            <PhotoView photo={{ ...w.after, name: "" }} />
            <span>{w.title}</span>
          </button>
        ))}
      </div>
      {edit && (
        <Link className="text-action" href={path("work", work.id)}>
          Edit karya ini <CaretRight />
        </Link>
      )}
    </>
  );
}
