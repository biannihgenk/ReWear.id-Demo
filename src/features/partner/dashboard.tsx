import { unread } from "@/domain/chat";
import { MessagesLink } from "../commerce/messages";
import { curationLabels, platform } from "@/domain/platform";
import { business, wallet, ticketStatus } from "@/domain/business";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { rupiah, type Maker } from "@/data/catalog";
import { closed, earnings, rating, type Order } from "@/domain/commerce";
import { needsWork } from "@/domain/partner";
import { Art, Heading, PhotoView } from "../buyer/shared";
import {
  CaretRight,
  Star,
  Headset,
  Sparkle,
  ArrowsLeftRight,
  ClockCounterClockwise,
  MagnifyingGlass,
} from "../buyer/icons";
import { orderNumber, useCommerce } from "../commerce/common";
import { Badge, Jump, path, Scene, titleOf } from "./shared";

type Props = { maker: Maker; orders: Order[] };
export function Row({ order: o }: { order: Order }) {
  const { c } = useCommerce();
  const count = unread(c, true, o.messages ?? []).length;
  return (
    <Link href={path("order", o.id)} className="p-row">
      <Art snapshot={o.concept} id={o.concept.design} />
      <div>
        <small>
          {orderNumber(o)} · {o.buyerName ?? "Buyer"}
          {count > 0 && <strong> · {count} pesan baru</strong>}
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
function Empty() {
  return (
    <div className="empty">
      <Scene name="empty" />
      <p>Belum ada pesanan.</p>
      <Link className="action" href="/buyer">
        Buka Buyer
      </Link>
    </div>
  );
}
export function Dashboard({ maker, orders }: Props) {
  const { c } = useCommerce();
  const { active, pending, working, income, held, available } = wallet(c);
  const { profile } = business(c);
  const done = orders.filter((o) => o.settlement).length;
  const open = c.tickets.filter(
    (t) =>
      ticketStatus(t) !== "closed" && orders.some((o) => o.id === t.orderId),
  ).length;
  const urgent =
    working.find((o) => o.status === "revision") ??
    pending[0] ??
    working.find(needsWork) ??
    working[0];
  return (
    <>
      <div className="p-welcome">
        <PhotoView photo={profile.portrait} />
        <div>
          <h1>{maker.name}</h1>
          <small>
            {maker.area} ·{" "}
            {platform(c).curation[maker.id] !== "verified"
              ? curationLabels[platform(c).curation[maker.id]!]
              : profile.available
                ? "Mitra aktif"
                : "Dijeda"}{" "}
            · Demo
          </small>
        </div>
        <span>
          <Star weight="fill" aria-hidden />
          {rating(maker, c).value}
        </span>
      </div>
      {platform(c).curation[maker.id] !== "verified" && (
        <p className="p-reminder">
          Kurasi ·{" "}
          {
            platform(c).audit.find(
              (l) => l.entity === "makers" && l.ref === maker.id,
            )?.reason
          }
        </p>
      )}
      <section className="p-totals">
        <Link href={path("wallet")}>
          <small>Saldo siap tarik</small>
          <strong>{rupiah(available)}</strong>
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
      <div className="b-quick">
        <Link href={path("growth")}>
          <Sparkle weight="fill" aria-hidden /> Promosi
        </Link>
        <Link href={path("tickets")}>
          <Headset aria-hidden /> Tiket · {open}
        </Link>
        <Link href="/buyer">
          <ArrowsLeftRight aria-hidden /> Buyer
        </Link>
      </div>
      {urgent && (
        <Link className="p-reminder" href={path("order", urgent.id)}>
          <ClockCounterClockwise size={22} />
          <span>
            {urgent.status === "paid"
              ? "Tinjau pesanan masuk"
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
        <Empty />
      ) : (
        <>
          <Heading to={path("orders") + "&tab=new"}>Pesanan masuk</Heading>
          {pending.length ? (
            <Row order={pending.at(-1)!} />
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
      <Heading>Performa usaha</Heading>
      <dl className="p-size">
        <div>
          <dt>Total upah bersih</dt>
          <dd>{rupiah(income)}</dd>
        </div>
        <div>
          <dt>Pesanan selesai</dt>
          <dd>{done}</dd>
        </div>
      </dl>
      <Jump label="Panduan kerja mitra" to={path("guide")} />
    </>
  );
}
const filters = {
  all: "Semua",
  new: "Masuk",
  work: "Dikerjakan",
  active: "Aktif",
  attention: "Perlu tindakan",
  waiting: "Menunggu Buyer",
  production: "Produksi",
  done: "Selesai",
  closed: "Riwayat",
};
export function OrderList({ orders }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") ?? "all";
  const [query, setQuery] = useState("");
  const rows = orders.filter((o) => {
    if (
      (tab === "attention" && !needsWork(o)) ||
      (tab === "waiting" &&
        !["inspection", "cancelPending", "delivered"].includes(o.status)) ||
      (tab === "production" &&
        !["approved", "cutting", "sewing", "packing"].includes(o.status)) ||
      (tab === "done" && o.status !== "completed") ||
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
      <MessagesLink partner />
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
      <p className="hint">
        {rows.length} pesanan · Terbaru dahulu · Nilai upah bersih
      </p>
      {!orders.length ? (
        <Empty />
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
          <p>Tidak ada pesanan yang cocok.</p>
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
