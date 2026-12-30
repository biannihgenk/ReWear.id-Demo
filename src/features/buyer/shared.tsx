import { stories } from "@/data/editorial";
import { Flat } from "../partner/flat";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { BookmarkSimple, CaretRight, CrownSimple } from "./icons";
import { useBuyer } from "./state";
import { toggle, type Photo } from "@/domain/buyer";
import { rupiah, makerById, type Design } from "@/data/catalog";
export const route = (view: string, id?: string) =>
  view === "home"
    ? "/buyer"
    : "/buyer?view=" + view + (id ? "&id=" + encodeURIComponent(id) : "");

export function useMakerParam() {
  const maker = makerById(useSearchParams().get("maker") ?? "");
  return maker ? "&maker=" + maker.id : "";
}
export function Art({
  id,
  alt = "",
  wide = false,
  snapshot,
  template = false,
}: {
  id: string;
  alt?: string;
  wide?: boolean;
  template?: boolean;
  snapshot?: import("@/domain/buyer").Concept;
}) {
  const { state } = useBuyer();
  const photo = snapshot
    ? (snapshot.prediction?.render ?? snapshot.spec?.preview)
    : template &&
      state.commerce.platform?.templates.find((t) => t.id === id)?.preview;
  if (snapshot?.sketch && !snapshot.prediction?.render)
    return <Flat c={snapshot} />;
  if (photo && photo.source instanceof Blob)
    return <LocalPhoto blob={photo.source} name={alt} />;
  return (
    <Image
      src={`/buyer/${id}.webp`}
      alt={alt}
      width={wide ? 1440 : 412}
      height={wide ? 720 : 412}
      unoptimized
      loading={wide ? "eager" : "lazy"}
    />
  );
}
function LocalPhoto({ blob, name }: { blob: Blob; name: string }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  // Object URLs live only for the lifetime of this element.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt={name} width={480} height={480} />;
}
export function PhotoView({ photo }: { photo: Photo }) {
  return typeof photo.source === "string" ? (
    <Art id={photo.source} alt={photo.name} />
  ) : (
    <LocalPhoto blob={photo.source} name={photo.name} />
  );
}
export function Heading({
  children,
  to,
  label = "Lihat semua",
}: {
  children: ReactNode;
  to?: string;
  label?: string;
}) {
  return (
    <div className="section-head">
      <h2>{children}</h2>
      {to && (
        <Link href={to}>
          {label}
          <CaretRight size={15} aria-hidden />
        </Link>
      )}
    </div>
  );
}
export function Save({ id, title }: { id: string; title: string }) {
  const { state, update, notify } = useBuyer();
  const active = state.saved.includes(id);
  return (
    <button
      type="button"
      className="save"
      aria-pressed={active}
      aria-label={`Simpan ${title}`}
      onClick={async () => {
        const next = await update((s) => ({
          ...s,
          saved: toggle(s.saved, id),
        }));
        notify(
          next.saved.includes(id)
            ? "Disimpan ke koleksi"
            : "Dihapus dari koleksi",
        );
      }}
    >
      <BookmarkSimple
        size={21}
        weight={active ? "fill" : "regular"}
        aria-hidden
      />
    </button>
  );
}
export function DesignCard({
  item,
  look = false,
}: {
  item: Design;
  look?: boolean;
}) {
  const { state } = useBuyer();
  const params = useSearchParams();
  const back =
    params.get("view") === "discover"
      ? "&back=" + encodeURIComponent(params.toString())
      : "";
  const makerParam = useMakerParam();
  const owned = state.owned.includes(item.id);
  return (
    <article className="design-card">
      <Link href={route("detail", item.id) + back + makerParam}>
        <div className="photo">
          <Art template id={(look ? "look-" : "") + item.id} />
        </div>
        <h3>{look ? (stories[item.id]?.title ?? item.title) : item.title}</h3>
        <div className="meta">
          {look ? (
            (stories[item.id]?.collection ?? item.style) + " · " + item.material
          ) : item.price > 0 ? (
            <>
              <CrownSimple size={16} weight="fill" aria-hidden />
              {owned ? "Terbuka" : rupiah(item.price)}
            </>
          ) : (
            "Gratis"
          )}
        </div>
      </Link>
      <Save id={item.id} title={item.title} />
    </article>
  );
}
export function Empty({
  children,
  href,
  label,
}: {
  children: ReactNode;
  href: string;
  label: string;
}) {
  return (
    <div className="empty">
      <p>{children}</p>
      <Link className="action" href={href}>
        {label}
      </Link>
    </div>
  );
}
