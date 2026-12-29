import { newId } from "@/domain/id";
import { verified } from "@/domain/platform";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { businessRules as rules } from "@/config/business";
import { rupiah } from "@/data/catalog";
import { earnings, rating, primaryMaker } from "@/domain/commerce";
import {
  day,
  business,
  charge,
  promotionEnd,
  wallet,
  type Charge,
} from "@/domain/business";
import { makerOrders } from "@/domain/partner";
import { Heading, route, Art } from "../buyer/shared";
import { CaretRight } from "../buyer/icons";
import {
  Confirm,
  dateLabel,
  orderNumber,
  useCommerce,
} from "../commerce/common";
import { Jump, path, Scene, titleOf } from "../partner/shared";
import { useStudio } from "./shared";
const reason = (t: Charge) => (t.kind === "withdraw" ? "Penarikan" : "Promosi");
function Payment({ promo = false }: { promo?: boolean }) {
  const { c, commit } = useCommerce();
  const router = useRouter();
  const { available } = wallet(c);
  const b = business(c);
  const [value, set] = useState("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const amount = promo ? rules.promotionPrice : Number(value);
  const valid =
    amount > 0 && amount <= available && Number.isSafeInteger(amount);
  async function pay() {
    if (!valid || busy) return;
    wait(true);
    const id = newId();
    const next = await commit((data) =>
      charge(
        data,
        promo ? "promotion" : "withdraw",
        id,
        amount,
        Date.now(),
        b.charges.length,
      ),
    );
    wait(false);
    if (business(next).charges.some((t) => t.id === id))
      router.push(path("transaction", id));
    else fail("Saldo atau status berubah. Periksa kembali transaksi.");
  }
  return (
    <div className="stack">
      {!promo && (
        <label className="field">
          Jumlah penarikan (Rp)
          <input
            type="text"
            inputMode="numeric"
            value={value}
            maxLength={12}
            placeholder="Contoh 50000"
            onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
          />
        </label>
      )}
      {((!valid && (promo || value)) || error) && (
        <p role="alert">
          {error || "Nominal harus positif dan tidak melebihi saldo tersedia."}
        </p>
      )}
      <Confirm
        label={promo ? "Aktifkan promosi" : "Tarik saldo"}
        title={
          promo ? "Gunakan saldo untuk promosi?" : "Tarik ke rekening demo?"
        }
        confirm={promo ? "Bayar promosi" : "Konfirmasi penarikan"}
        disabled={
          !valid ||
          busy ||
          (promo &&
            (c.platform?.hidden.includes(primaryMaker) ||
              !b.profile.available ||
              !verified(c, primaryMaker)))
        }
        onConfirm={pay}
      >
        <p>
          {rupiah(amount)} akan dipotong dari saldo simulasi. Sisa{" "}
          {rupiah(available - amount)}. Tidak ada pembayaran riil.
        </p>
      </Confirm>
    </div>
  );
}
export function Wallet() {
  const { c } = useCommerce();
  const w = wallet(c);
  const [filter, choose] = useState("Semua");
  const rows = [
    ...makerOrders(c, primaryMaker).map((o) => ({
      id: o.id,
      title: titleOf(o),
      label: o.refund
        ? "Dikembalikan"
        : o.settlement
          ? "Cair"
          : o.status === "paid"
            ? "Estimasi"
            : "Escrow",
      at: o.settlement?.at ?? o.refund?.at ?? o.payment.at,
      amount: o.refund ? 0 : earnings(o.quote).makerNet,
      tag: orderNumber(o),
    })),
    ...business(c).charges.map((t) => ({
      id: t.id,
      title: reason(t),
      label: "Pengeluaran",
      at: t.at,
      amount: -t.amount,
      tag: "Berhasil",
    })),
  ]
    .sort((a, b) => b.at - a.at)
    .filter((row) => filter === "Semua" || row.label === filter);
  return (
    <>
      <div className="p-cover">
        <Scene name="stitch" />
        <div>
          <small>Saldo siap tarik · Demo</small>
          <h2>{rupiah(w.available)}</h2>
          <p>Escrow · {rupiah(w.held)}</p>
        </div>
      </div>
      <p className="hint">
        Total upah bersih {rupiah(w.income)}. Dana escrow tersedia setelah Buyer
        mengonfirmasi penerimaan.
      </p>
      <Payment />
      <Heading>Aktivitas dompet</Heading>
      <div className="chips">
        {["Semua", "Cair", "Escrow", "Pengeluaran"].map((k) => (
          <button key={k} aria-pressed={k === filter} onClick={() => choose(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="list">
        {rows.map((t) => (
          <Link key={t.id} href={path("transaction", t.id)}>
            <div>
              {t.title}
              <p className="micro">
                {t.tag} · {dateLabel(t.at)}
              </p>
            </div>
            <span className="b-amount">
              {t.amount < 0 ? "−" : ""}
              {rupiah(Math.abs(t.amount))}
              <small>{t.label}</small>
            </span>
            <CaretRight />
          </Link>
        ))}
      </div>
      {!rows.length && (
        <p className="hint">Tidak ada transaksi pada kategori ini.</p>
      )}
    </>
  );
}
export function Transaction({ id }: { id: string }) {
  const { c } = useCommerce();
  const t = business(c).charges.find((t) => t.id === id);
  const o = makerOrders(c, primaryMaker).find((o) => o.id === id);
  if (t)
    return (
      <div className="receipt">
        <Art id="wallet" />
        <h2>{reason(t)} berhasil</h2>
        <strong>{rupiah(t.amount)}</strong>
        <p>
          {dateLabel(t.at)} · {t.id.slice(0, 8)}
        </p>
        <p>
          {t.until
            ? "Berlaku hingga " + dateLabel(t.until)
            : "Dikirim ke rekening demo"}{" "}
          · Simulasi lokal
        </p>
        <Link className="action" href={path("wallet")}>
          Lihat dompet
        </Link>
        {t.until && (
          <Link className="text-action" href={path("growth")}>
            Lihat promosi
          </Link>
        )}
      </div>
    );
  if (!o) return <Jump to={path("wallet")} label="Kembali ke dompet" />;
  const split = earnings(o.quote);
  return (
    <>
      <h2>{titleOf(o)}</h2>
      <p className="hint">
        {orderNumber(o)} · {dateLabel(o.payment.at)}
      </p>
      <div className="breakdown">
        <p>
          Jasa jahit<span>{rupiah(o.quote.sewing)}</span>
        </p>
        <p>
          {!o.settlement && !o.refund && "Estimasi "}Komisi{" "}
          {o.quote.commissionPercent}%
          <span>{rupiah(o.refund ? 0 : split.commission)}</span>
        </p>
        <p>
          Upah bersih<strong>{rupiah(o.refund ? 0 : split.makerNet)}</strong>
        </p>
      </div>
      <p className="p-benefit">
        {o.refund
          ? "Dana dikembalikan"
          : o.settlement
            ? "Cair · " + dateLabel(o.settlement.at)
            : o.status === "paid"
              ? "Estimasi · Menunggu validasi"
              : "Ditahan di escrow"}
      </p>
      <Jump to={path("order", id)} label="Rincian pesanan" />
    </>
  );
}
export function Growth() {
  const { c } = useCommerce();
  const maker = useStudio();
  const b = business(c);
  const w = wallet(c);
  const stats = rating(maker, c);
  const [now] = useState(() => Date.now());
  const paid = makerOrders(c, primaryMaker).flatMap((o) =>
    o.settlement ? [o.settlement] : [],
  );
  const weeks = Array.from({ length: 4 }, (_, i) => {
    const end = now - (3 - i) * 7 * day;
    const start = end - 7 * day;
    return {
      start,
      total: paid.reduce(
        (sum, t) => (t.at > start && t.at <= end ? sum + t.makerNet : sum),
        0,
      ),
    };
  });
  const max = Math.max(1, ...weeks.map((w) => w.total));
  return (
    <>
      <div className="p-cover">
        <Art id="campaign" />
        <div>
          <small>Promosi marketplace</small>
          <h2>
            {maker.sponsor
              ? "Sponsor aktif"
              : promotionEnd(b) > now
                ? "Promosi dijeda"
                : "Tampilkan karyamu"}
          </h2>
          {maker.sponsor && <p>Hingga {dateLabel(promotionEnd(b))}</p>}
        </div>
      </div>
      <dl className="p-size">
        <div>
          <dt>Pesanan selesai</dt>
          <dd>{paid.length}</dd>
        </div>
        <div>
          <dt>{stats.count} ulasan</dt>
          <dd>{stats.value} / 5</dd>
        </div>
      </dl>
      <Heading>Listing unggulan</Heading>
      <p>
        Profil berlabel Sponsor mendapat prioritas di rekomendasi Buyer.{" "}
        {rupiah(rules.promotionPrice)} untuk {rules.promotionDays} hari.
        Pembelian saat aktif memperpanjang masa promosi.
      </p>
      <p className="hint">
        Saldo demo {rupiah(w.available)} ·{" "}
        {c.platform?.hidden.includes(primaryMaker)
          ? "Penempatan dijeda oleh Admin."
          : !verified(c, primaryMaker)
            ? "Menunggu verifikasi mitra."
            : b.profile.available
              ? "Simulasi tanpa biaya nyata"
              : "Aktifkan penerimaan pesanan dahulu."}
      </p>
      <Payment promo />
      <Jump to={route("makers")} label="Pratinjau marketplace Buyer" />
      <Heading>Upah bersih 28 hari terakhir</Heading>
      <p className="micro">Per tujuh hari, berdasarkan tanggal pencairan.</p>
      <dl className="b-earnings">
        {weeks.map(({ start, total }) => (
          <div key={start}>
            <dt>
              {new Date(start).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
              })}
            </dt>
            <dd>
              <span aria-hidden>
                <i style={{ width: (total / max) * 100 + "%" }} />
              </span>
              {rupiah(total)}
            </dd>
          </div>
        ))}
      </dl>
      <Heading>Riwayat promosi</Heading>
      <div className="list">
        {b.charges
          .filter((t) => t.kind === "promotion")
          .map((t) => (
            <Link key={t.id} href={path("transaction", t.id)}>
              <div>
                {dateLabel(t.at)}
                <p className="micro">Hingga {dateLabel(t.until!)}</p>
              </div>
              <span>{rupiah(t.amount)}</span>
              <CaretRight />
            </Link>
          ))}
      </div>
    </>
  );
}
