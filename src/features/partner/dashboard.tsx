import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { rupiah, type Maker } from "@/data/catalog";
import { closed, earnings, rating, type Order } from "@/domain/commerce";
import { summary, practiceOrders, needsWork } from "@/domain/partner";
import { Art, Heading, route } from "../buyer/shared";
import {
  CaretRight,
  Star,
  ClockCounterClockwise,
  MagnifyingGlass,
} from "../buyer/icons";
import {
  Confirm,
  orderNumber,
  dateLabel,
  useCommerce,
} from "../commerce/common";
import { Badge, Jump, path, Scene, titleOf } from "./shared";

type Props = { maker: Maker; orders: Order[] };
export function Row({ order: o }: { order: Order }) {
  return (
    <Link href={path("order", o.id)} className="p-row">
      <Art id={o.concept.design} />
      <div>
        <small>
          {orderNumber(o)} · {o.buyerName ?? "Buyer"}
        </small>
        <h3>{titleOf(o)}</h3>
        <p>
          {o.status === "revision"
            ? o.events.at(-1)?.note
            : o.note ||
              o.concept.note ||
              o.concept.changes.join(", ") ||
              o.concept.style}
        </p>
        <small>
          {o.concept.mode} · {o.concept.material} ·{" "}
          {o.handover === "direct" ? "Langsung" : "Kurir"}
        </small>
      </div>
      <div className="p-row-bottom">
        <Badge order={o} />
        <strong>{rupiah(o.refund ? 0 : earnings(o.quote).makerNet)}</strong>
        <CaretRight aria-hidden />
      </div>
    </Link>
  );
}
function Empty({ maker }: { maker: Maker }) {
  const { update } = useCommerce();
  return (
    <div className="empty">
      <Scene name="empty" />
      <h2>Meja kerja masih kosong</h2>
      <p>
        Buat pesanan dari Buyer untuk {maker.name} atau mulai dengan data
        latihan.
      </p>
      <Link className="action" href={route("maker", maker.id)}>
        Pesan sebagai Buyer
      </Link>
      <Confirm
        title="Tambahkan pesanan latihan?"
        label="Coba pesanan latihan"
        confirm="Tambahkan"
        onConfirm={() =>
          void update((s) => practiceOrders(s, maker.id, Date.now()))
        }
      >
        <p>
          Dua pesanan contoh juga akan terlihat di riwayat Buyer pada perangkat
          ini.
        </p>
      </Confirm>
    </div>
  );
}
export function Dashboard({ maker, orders }: Props) {
  const { c } = useCommerce();
  const { active, pending, working, income, held } = summary(orders);
  const urgent =
    working.find((o) => o.status === "revision") ??
    pending[0] ??
    working.find(needsWork) ??
    working[0];
  return (
    <>
      <div className="p-welcome">
        <Art id={maker.id} />
        <div>
          <h1>{maker.name}</h1>
          <small>{maker.area}, Malang · Mitra aktif</small>
        </div>
        <span>
          <Star weight="fill" aria-hidden />
          {rating(maker, c).value}
        </span>
      </div>
      <section className="p-totals">
        <Link href={path("wallet")}>
          <small>Upah bersih</small>
          <strong>{rupiah(income)}</strong>
          <span>Tertahan · {rupiah(held)}</span>
          <CaretRight aria-hidden />
        </Link>
        <div>
          <Link href={path("orders") + "&tab=active"}>
            <strong>{active.length}</strong>Aktif
          </Link>
          <Link href={path("orders") + "&tab=new"}>
            <strong>{pending.length}</strong>Perlu validasi
          </Link>
        </div>
      </section>
      {urgent && (
        <Link className="p-reminder" href={path("order", urgent.id)}>
          <ClockCounterClockwise size={22} />
          <span>
            {urgent.status === "paid"
              ? "Tinjau pesanan terlama"
              : urgent.status === "revision"
                ? "Tinjau revisi pelanggan"
                : urgent.status === "inspection"
                  ? "Tunggu persetujuan pola"
                  : "Cek progres pesanan"}{" "}
            · {orderNumber(urgent)}
          </span>
          <CaretRight />
        </Link>
      )}
      {!orders.length ? (
        <Empty maker={maker} />
      ) : (
        <>
          <Heading to={path("orders") + "&tab=new"}>Pesanan masuk</Heading>
          {pending.length ? (
            <Row order={pending[0]!} />
          ) : (
            <p className="hint">Semua pesanan sudah ditinjau.</p>
          )}
          <Heading to={path("orders") + "&tab=work"}>Sedang dikerjakan</Heading>
          {working.length ? (
            working.slice(0, 3).map((o) => <Row order={o} key={o.id} />)
          ) : (
            <p className="hint">Pesanan yang diterima akan tampil di sini.</p>
          )}
        </>
      )}
      <Jump label="Panduan kerja mitra" to={path("guide")} />
    </>
  );
}
const filters = {
  all: "Semua",
  new: "Masuk",
  work: "Dikerjakan",
  active: "Aktif",
  closed: "Riwayat",
};
export function OrderList({
  orders,
  maker,
  updates = false,
}: Props & { updates?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") ?? "all";
  const [query, setQuery] = useState("");
  const rows = orders.filter((o) => {
    if (updates && !needsWork(o)) return false;
    if (
      (tab === "new" && o.status !== "paid") ||
      (tab === "work" && (o.status === "paid" || closed(o))) ||
      (tab === "active" && closed(o)) ||
      (tab === "closed" && !closed(o))
    )
      return false;
    return [titleOf(o), o.buyerName, orderNumber(o), o.concept.material]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim());
  });
  return (
    <>
      {!updates && (
        <>
          <div className="search">
            <MagnifyingGlass size={20} />
            <input
              aria-label="Cari pesanan"
              type="search"
              placeholder="Cari nomor, nama, atau desain"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="chips">
            {Object.entries(filters).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={tab === key}
                onClick={() => router.replace(path("orders") + "&tab=" + key)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="hint">
        {rows.length} pesanan · Terlama dahulu · Nilai upah bersih
      </p>
      {!orders.length ? (
        <Empty maker={maker} />
      ) : rows.length ? (
        <>
          <h2 className="sr-only">Daftar pesanan mitra</h2>
          {rows.map((o) => (
            <Row key={o.id} order={o} />
          ))}
        </>
      ) : (
        <div className="empty">
          <Scene name="empty" />
          <p>
            {updates
              ? "Tidak ada tindakan mendesak."
              : "Tidak ada pesanan yang cocok."}
          </p>
          <Button
            onClick={() => {
              setQuery("");
              router.replace(path("orders"));
            }}
          >
            Lihat semua pesanan
          </Button>
        </div>
      )}
    </>
  );
}
export function Wallet({ orders }: { orders: Order[] }) {
  const { income, held } = summary(orders);
  return (
    <>
      <div className="p-cover">
        <Scene name="stitch" />
        <div>
          <small>Upah selesai · Simulasi</small>
          <h2>{rupiah(income)}</h2>
          <p>Tertahan · {rupiah(held)}</p>
        </div>
      </div>
      <p className="hint">
        Upah bersih ditahan sejak pesanan diterima hingga pelanggan
        mengonfirmasi penerimaan. Bahan dan ongkir dihitung terpisah. Belum ada
        pencairan nyata.
      </p>
      <Heading>Rincian upah</Heading>
      <div className="list">
        {orders
          .slice()
          .reverse()
          .map((o) => (
            <Link key={o.id} href={path("order", o.id)}>
              <div>
                {orderNumber(o)}
                <p className="micro">
                  {o.refund
                    ? "Dikembalikan"
                    : o.settlement
                      ? "Selesai"
                      : o.status === "paid"
                        ? "Estimasi"
                        : "Tertahan"}{" "}
                  · {dateLabel(o.payment.at)}
                </p>
              </div>
              <span>{rupiah(o.refund ? 0 : earnings(o.quote).makerNet)}</span>
              <CaretRight />
            </Link>
          ))}
      </div>
      {!orders.length && <p className="hint">Belum ada transaksi.</p>}
    </>
  );
}
export function Profile({ maker }: { maker: Maker }) {
  const router = useRouter();
  const { commit } = useCommerce();
  return (
    <>
      <div className="p-welcome">
        <Art id={maker.id} />
        <div>
          <h2>{maker.name}</h2>
          <small>
            {maker.area} · {maker.skill}
          </small>
        </div>
      </div>
      <p className="hint">
        Profil demo terkurasi · Identitas dan foto ilustratif.
      </p>
      <Jump to={path("guide")} label="Panduan & standar mutu" />
      <Jump
        to={route("maker", maker.id)}
        label="Lihat profil publik di Buyer"
      />
      <Heading>Contoh transformasi</Heading>
      <div className="compare">
        <figure>
          <Scene name="before" alt="Kemeja biru panjang" />
          <figcaption>Sebelum</figcaption>
        </figure>
        <figure>
          <Scene name="after" alt="Kemeja pendek panel batik" />
          <figcaption>Sesudah</figcaption>
        </figure>
      </div>
      <div className="list">
        <Link href="/buyer">Buka Buyer</Link>
        <Link href="/demo">Kembali ke pilihan peran</Link>
      </div>
      <div className="stack">
        <Button
          variant="secondary"
          onClick={async () => {
            await commit((c) => ({ ...c, portal: undefined }));
            router.replace(path("login"));
          }}
        >
          Keluar / ganti mitra
        </Button>
      </div>
    </>
  );
}
