import { conceptInfo } from "@/domain/platform";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useOptimistic, useTransition } from "react";
import { businessRules as rules } from "@/config/business";
import { makerById, rupiah } from "@/data/catalog";
import { useStudio } from "../business/shared";
import {
  buyerOrders,
  available,
  balance,
  pay,
  quote,
  type Checkout,
} from "@/domain/commerce";
import { Art, PhotoView, Empty, Heading, route } from "../buyer/shared";
import { CheckCircle, Storefront, Truck } from "../buyer/icons";
import {
  Breakdown,
  Confirm,
  GarmentPair,
  orderNumber,
  Specifications,
  useCommerce,
} from "./common";

type DraftChange = Partial<Pick<Checkout, "handover" | "note" | "redeem">>;
export function CheckoutPage({ id }: { id: string }) {
  const { state, c, commit, update, notify } = useCommerce();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const order = buyerOrders(c).find((o) => o.id === id);
  const [saving, startSaving] = useTransition();
  const [draft, preview] = useOptimistic(
    c.drafts.find((item) => item.id === id),
    (current, fields: DraftChange) =>
      current ? { ...current, ...fields } : current,
  );
  const concept = state.history.find((d) => d.id === draft?.conceptId);
  const studio = useStudio();
  const maker =
    draft?.makerId === studio.id ? studio : makerById(draft?.makerId ?? "");
  if (order)
    return (
      <div className="receipt">
        <CheckCircle weight="duotone" size={68} aria-hidden />
        <h2>Pesanan berhasil dibuat</h2>
        <p>
          {orderNumber(order)} · {rupiah(order.payment.amount)}
        </p>
        <p>
          Pembayaran simulasi diterima. Penjahit akan meninjau desain dan
          memeriksa bahan sebelum kamu menyetujui pola.
        </p>
        <GarmentPair concept={order.concept} />
        <Link className="action" href={route("order", order.id)}>
          Lacak pesanan
        </Link>
        <Link className="text-action" href={route("orders")}>
          Semua pesanan
        </Link>
      </div>
    );
  if (!draft || !maker || !concept)
    return (
      <Empty href={route("makers")} label="Pilih penjahit">
        Ringkasan ini sudah tidak tersedia.
      </Empty>
    );
  if (!available(c, maker.id))
    return (
      <Empty
        href={route("makers") + "&concept=" + concept.id}
        label="Pilih penjahit lain"
      >
        Studio sedang tidak menerima pesanan baru.
      </Empty>
    );
  const price = quote(maker, concept, draft);
  const points = balance(c);
  function patch(fields: DraftChange) {
    startSaving(async () => {
      preview(fields);
      await commit((data) => ({
        ...data,
        drafts: data.drafts.map((item) =>
          item.id === id ? { ...item, ...fields } : item,
        ),
      }));
    });
  }
  async function confirm() {
    if (pending || !draft) return;
    setPending(true);
    const next = await update((s) => ({
      ...s,
      commerce: pay(s.commerce, s.history, draft, Date.now()),
    }));
    setPending(false);
    if (next.commerce.orders.some((o) => o.id === id))
      router.replace(route("confirmation", id));
    else notify("Ringkasan berubah. Periksa kembali total pesanan.");
  }
  return (
    <>
      <GarmentPair concept={concept} />
      <Specifications concept={concept} measurements={c.measurements} paired />
      <Link
        className="resume"
        href={route("maker", maker.id) + "&concept=" + concept.id}
      >
        {maker.id === studio.id && c.business ? (
          <PhotoView photo={c.business.profile.portrait} />
        ) : (
          <Art id={maker.id} />
        )}
        <span>
          <strong>{maker.name}</strong>
          {maker.area} · {maker.days} hari
        </span>
      </Link>
      <Link
        className="text-action"
        href={route("settings") + "&checkout=" + id}
      >
        {c.measurements ? "Perbarui ukuran" : "Tambahkan ukuran (opsional)"}
      </Link>
      <fieldset className="choices">
        <legend>Penyerahan pakaian</legend>
        {(["direct", "courier"] as const).map((key) => (
          <label key={key}>
            <input
              type="radio"
              name="handover"
              value={key}
              checked={draft.handover === key}
              onChange={() => patch({ handover: key })}
            />
            {key === "direct" ? (
              <Storefront size={23} aria-hidden />
            ) : (
              <Truck size={23} aria-hidden />
            )}
            <span>
              {key === "direct" ? "Antar dan ambil sendiri" : "Kurir lokal"}
            </span>
            <strong>
              {key === "direct" ? "Gratis" : rupiah(rules.courierFee)}
            </strong>
          </label>
        ))}
      </fieldset>
      <p className="micro">
        {draft.handover === "direct"
          ? "Serahkan dan ambil pakaian di atelier mitra."
          : "Simulasi jemput dan antar di Malang. Biaya sudah termasuk perjalanan pulang."}
      </p>
      <label className="field">
        Catatan untuk penjahit
        <textarea
          rows={2}
          maxLength={400}
          placeholder="Tambahkan detail lain jika perlu"
          value={draft.note}
          onChange={(e) => patch({ note: e.target.value })}
        />
      </label>
      <Heading>Rincian biaya</Heading>
      {(points >= rules.redemptionPoints || draft.redeem) && (
        <label className="checkline">
          <input
            type="checkbox"
            checked={draft.redeem}
            onChange={(e) => patch({ redeem: e.target.checked })}
          />
          Tukar {rules.redemptionPoints} poin · Hemat{" "}
          {rupiah(rules.redemptionValue)}
        </label>
      )}
      <Breakdown price={price} />
      <div className="purchase">
        {price.pointsUsed > points && (
          <p role="alert">
            Poin tidak cukup. Batalkan penukaran untuk melanjutkan.
          </p>
        )}
        <Confirm
          title="Konfirmasi pembayaran"
          label={pending ? "Memproses…" : "Bayar · " + rupiah(price.total)}
          confirm="Bayar simulasi"
          disabled={saving || pending || price.pointsUsed > points}
          onConfirm={confirm}
        >
          <p>
            <strong>{conceptInfo(concept)?.title}</strong>
            <br />
            {maker.name} · {maker.days} hari
          </p>
          <Breakdown price={price} />
          <p className="micro">
            Simulasi ini tidak memindahkan uang atau memanggil kurir.
          </p>
        </Confirm>
        <small>Simulasi pembayaran</small>
      </div>
    </>
  );
}
