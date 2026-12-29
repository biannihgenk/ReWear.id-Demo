import { conceptInfo } from "@/domain/platform";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/controls";
import { rupiah } from "@/data/catalog";
import type { Concept } from "@/domain/buyer";
import {
  amend,
  makerName,
  orderCode,
  labels,
  type Commerce,
  type Measurements,
  type Order,
} from "@/domain/commerce";
import { useBuyer } from "../buyer/state";
import { Art, PhotoView, route } from "../buyer/shared";
import { CaretRight } from "../buyer/icons";

export function useCommerce() {
  const { state, update, notify } = useBuyer();
  async function commit(edit: (c: Commerce) => Commerce) {
    const next = await update((s) => ({ ...s, commerce: edit(s.commerce) }));
    return next.commerce;
  }
  const changeOrder = (id: string, edit: (o: Order) => Order) =>
    commit((c) => amend(c, id, edit));
  return { state, c: state.commerce, commit, changeOrder, notify, update };
}
export const dateLabel = (timestamp: number) =>
  new Date(timestamp).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export const orderNumber = (order: Order) => orderCode(order.id);
export function Confirm({
  title,
  label,
  confirm,
  onConfirm,
  children,
  disabled = false,
}: {
  title: string;
  label: string;
  confirm: string;
  onConfirm: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {label}
      </Button>
      <dialog className="sheet" aria-label={title} ref={dialog}>
        <h2>{title}</h2>
        {children}
        <div className="sheet-buttons">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Batal
          </Button>
          <Button
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {confirm}
          </Button>
        </div>
      </dialog>
    </>
  );
}
export function GarmentPair({
  concept,
  final = false,
}: {
  concept: Concept;
  final?: boolean;
}) {
  const design = conceptInfo(concept);
  return (
    <div className="compare">
      <figure>
        <PhotoView photo={concept.photos[0]!} />
        <figcaption>Sebelum</figcaption>
      </figure>
      <figure>
        <Art id={design.id} snapshot={concept} alt={design.title} />
        <figcaption>
          {concept.prediction?.render
            ? "Konsep Gemini"
            : final
              ? "Hasil simulasi"
              : "Rencana desain"}
        </figcaption>
      </figure>
    </div>
  );
}
export function Specifications({
  concept,
  measurements,
  paired = false,
}: {
  paired?: boolean;
  concept: Concept;
  measurements: Measurements | null;
}) {
  return (
    <div className="spec">
      <strong>{conceptInfo(concept)?.title}</strong>
      <p>{[concept.style, concept.material, ...concept.changes].join(" · ")}</p>
      {concept.finish}
      <p>{concept.prediction?.analysis}</p>
      {concept.note && <p>{concept.note}</p>}
      {measurements && (
        <p>
          Dada {measurements.chest} cm · Pinggang {measurements.waist} cm ·
          Lengan {measurements.sleeve} cm
        </p>
      )}
      {(!paired || concept.photos.length > 1) && (
        <div className="thumbs">
          {concept.photos.map((photo, index) => (
            <PhotoView key={index} photo={photo} />
          ))}
        </div>
      )}
    </div>
  );
}
export function Breakdown({ price }: { price: Order["quote"] }) {
  return (
    <div className="breakdown">
      <p>
        Jasa jahit <span>{rupiah(price.sewing)}</span>
      </p>
      <p>
        Bahan tambahan <span>{rupiah(price.material)}</span>
      </p>
      <p>
        {price.shipping ? "Kurir lokal" : "Antar dan ambil sendiri"}{" "}
        <span>{price.shipping ? rupiah(price.shipping) : "Gratis"}</span>
      </p>
      {price.discount > 0 && (
        <p>
          Potongan poin <span>−{rupiah(price.discount)}</span>
        </p>
      )}
      <p>
        <strong>Total</strong>
        <strong>{rupiah(price.total)}</strong>
      </p>
      <small>
        Komisi {price.commissionPercent}% sudah termasuk dalam jasa jahit dan
        dihitung setelah pesanan selesai.
      </small>
    </div>
  );
}
export function OrderRow({ order }: { order: Order }) {
  const { c } = useCommerce();
  return (
    <Link href={route("order", order.id)} className="resume order-row">
      <Art snapshot={order.concept} id={order.concept.design} />
      <div>
        <small>
          {orderNumber(order)} · {makerName(c, order.makerId)}
        </small>
        <strong>{conceptInfo(order.concept)?.title}</strong>
        <span>{labels[order.status]}</span>
      </div>
      <CaretRight aria-hidden />
    </Link>
  );
}
