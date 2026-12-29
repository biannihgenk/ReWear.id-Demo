import Link from "next/link";
import { useState } from "react";
import { ChatCircleTextIcon } from "@phosphor-icons/react/dist/csr/ChatCircleText";
import { rupiah } from "@/data/catalog";
import { conceptInfo } from "@/domain/platform";
import { connected, unread } from "@/domain/chat";
import {
  buyerOrders,
  closed,
  labels,
  makerName,
  type Order,
  type Status,
} from "@/domain/commerce";
import { Art, route } from "../buyer/shared";
import { ArrowRight, MagnifyingGlass } from "../buyer/icons";
import { dateLabel, orderNumber, useCommerce } from "./common";
import { Milestones, Estimate } from "./journey";
import { MessagesLink } from "./messages";
import styles from "./journey.module.css";

const needsResponse = (o: Order) =>
  ["inspection", "cancelPending", "delivered"].includes(o.status) ||
  (o.status === "completed" && !o.review);
const action: Partial<Record<Status, string>> = {
  paid: "Tinjau desain",
  accepted: "Lihat penyerahan",
  inspection: "Tinjau pola",
  revision: "Lihat revisi",
  cancelPending: "Tinjau pembatalan",
  ready: "Lihat penyerahan",
  shipping: "Lacak pengiriman",
  delivered: "Konfirmasi penerimaan",
  completed: "Berikan ulasan",
};
function OrderCard({ order: o }: { order: Order }) {
  const { c } = useCommerce();
  const count = unread(c, false, o.messages ?? []).length;
  return (
    <article className={styles.card} data-response={needsResponse(o)}>
      <Link
        className={"order-row " + styles.detail}
        href={route("order", o.id)}
      >
        <header>
          <small>
            {orderNumber(o)} · {dateLabel(o.payment.at)}
          </small>
          <b>{rupiah(o.payment.amount)}</b>
        </header>
        <div className={styles.item}>
          <Art snapshot={o.concept} id={o.concept.design} />
          <div>
            <h3>{conceptInfo(o.concept).title}</h3>
            <small>{makerName(c, o.makerId)}</small>
            <strong>{labels[o.status]}</strong>
          </div>
        </div>
        <Milestones order={o} />
        <footer>
          <Estimate order={o} />
          <b>
            {o.review || o.refund
              ? "Lihat detail"
              : (action[o.status] ?? "Lacak produksi")}
            <ArrowRight weight="bold" />
          </b>
        </footer>
      </Link>
      {connected(o) && (
        <Link
          className={styles.quick}
          href={route("chat", o.id)}
          aria-label={
            "Chat " + orderNumber(o) + (count ? " · " + count + " baru" : "")
          }
        >
          <ChatCircleTextIcon size={22} />
          {count > 0 && <i>{count}</i>}
        </Link>
      )}
    </article>
  );
}
const matches: Record<string, (o: Order) => boolean> = {
  Semua: () => true,
  Berjalan: (o) => !closed(o),
  Selesai: (o) => o.status === "completed",
  "Perlu respons": needsResponse,
  Dibatalkan: (o) => !!o.refund,
};
export function Orders() {
  const { c, state } = useCommerce();
  const [filter, setFilter] = useState("Semua"),
    [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const orders = buyerOrders(c);
  const list = orders
    .filter(
      (o) =>
        matches[filter]!(o) &&
        [
          orderNumber(o),
          makerName(c, o.makerId),
          conceptInfo(o.concept).title,
          labels[o.status],
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
    )
    .sort(
      (a, b) =>
        (filter === "Semua" || filter === "Berjalan"
          ? Number(needsResponse(b)) - Number(needsResponse(a))
          : 0) || b.events.at(-1)!.at - a.events.at(-1)!.at,
    );
  const drafts =
    filter === "Semua"
      ? c.drafts.flatMap((d) => {
          const design = state.history.find((h) => h.id === d.conceptId);
          return design &&
            [makerName(c, d.makerId), conceptInfo(design).title]
              .join(" ")
              .toLowerCase()
              .includes(query)
            ? [
                <Link
                  key={d.id}
                  className="resume"
                  href={route("checkout", d.id)}
                >
                  <Art snapshot={design} id={design.design} />
                  <span>
                    <strong>Lanjutkan pembayaran</strong>
                    {makerName(c, d.makerId)} · {conceptInfo(design).title}
                  </span>
                </Link>,
              ]
            : [];
        })
      : [];
  return (
    <>
      <div className={styles.stats}>
        {["Berjalan", "Selesai", "Perlu respons"].map((k) => (
          <button
            key={k}
            aria-label={"Ringkasan " + k}
            aria-pressed={k === filter}
            onClick={() => setFilter(k === filter ? "Semua" : k)}
          >
            <strong>{orders.filter(matches[k]!).length}</strong>
            {k}
          </button>
        ))}
      </div>
      <MessagesLink />
      <div className="search">
        <MagnifyingGlass size={20} />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Cari pesanan"
          placeholder="Cari pesanan atau mitra"
        />
      </div>
      <div className="chips">
        {Object.keys(matches).map((k) => (
          <button
            key={k}
            aria-pressed={k === filter}
            onClick={() => setFilter(k)}
          >
            {k}
          </button>
        ))}
      </div>
      {drafts}
      {list.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
      {!list.length && !drafts.length && (
        <div className="empty">
          <Art id="empty-bag" />
          <p>Tidak ada pesanan yang cocok.</p>
          <button
            className="action"
            onClick={() => {
              setSearch("");
              setFilter("Semua");
            }}
          >
            Lihat semua pesanan
          </button>
        </div>
      )}
    </>
  );
}
