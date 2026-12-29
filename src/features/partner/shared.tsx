import { conceptInfo } from "@/domain/platform";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { labels, type Order } from "@/domain/commerce";
import { operate, type Operation } from "@/domain/partner";
import { useCommerce } from "../commerce/common";
import { CaretRight } from "../buyer/icons";

export const titles = {
  messages: "Percakapan",
  chat: "Chat pesanan",
  consult: "Konsultasi",
  settings: "Edit profil",
  work: "Karya portofolio",
  transaction: "Detail transaksi",
  growth: "Promosi & performa",
  tickets: "Garansi & keluhan",
  reviews: "Ulasan pelanggan",
  home: "Beranda",
  orders: "Pesanan",
  wallet: "Dompet",
  profile: "Profil mitra",
  order: "Detail pesanan",
  tech: "AI Digital Tech-Pack",
  check: "Pre-Cutting Check",
  guide: "Panduan kerja",
  updates: "Notifikasi",
};
export type Screen = keyof typeof titles;
export const path = (view: Screen, id?: string) =>
  "/partner?view=" + view + (id ? "&id=" + encodeURIComponent(id) : "");
export const titleOf = (o: Order) => conceptInfo(o.concept).title;
export function Scene({ name, alt = "" }: { name: string; alt?: string }) {
  return (
    <Image
      unoptimized
      width={410}
      height={410}
      alt={alt}
      src={"/partner/" + name + ".webp"}
    />
  );
}
export function Jump({ to, label }: { to: string; label: string }) {
  return (
    <Link href={to} className="p-jump">
      {label}
      <CaretRight aria-hidden />
    </Link>
  );
}
export function Badge({ order }: { order: Order }) {
  return (
    <span aria-live="polite" className="p-tag" data-status={order.status}>
      {order.status === "paid" ? "Perlu validasi" : labels[order.status]}
    </span>
  );
}
export function useOperation(order: Order) {
  const router = useRouter();
  const { commit, notify } = useCommerce();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  async function run(action: Operation, screen: Screen = "order") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const next = await commit((c) =>
        operate(
          c,
          order.makerId,
          order.id,
          order.events.length,
          action,
          Date.now(),
        ),
      );
      const updated = next.orders.find((o) => o.id === order.id);
      if (updated?.status !== action.target) {
        notify("Periksa status terbaru dan kelengkapan data.");
        return;
      }
      router.replace(path(screen, order.id));
      window.scrollTo(0, 0);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, run };
}
