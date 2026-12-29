import { ChatCircleTextIcon } from "@phosphor-icons/react/dist/csr/ChatCircleText";
import { conversations } from "@/domain/chat";
import { newId } from "@/domain/id";
import { conceptInfo } from "@/domain/platform";
import { notices } from "@/domain/notices";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/controls";
import { rupiah } from "@/data/catalog";
import { currentPlan, switchPlan } from "@/domain/platform";
import { plans, type Plan } from "@/config/business";
import { balance, buyerOrders } from "@/domain/commerce";
import { Art, Heading, route, useMakerParam } from "./shared";
import {
  CaretRight,
  Sparkle,
  ArrowsLeftRight,
  Package,
  Bell,
  BookmarkSimple,
  ClockCounterClockwise,
  Storefront,
  Leaf,
  Headset,
  Gear,
} from "./icons";
import { Confirm, useCommerce } from "../commerce/common";
export function Account() {
  const { state, c } = useCommerce();
  const unread = notices(c).filter((e) => !c.read.includes(e.key)).length;
  const rows = [
    [
      "Profil & ukuran",
      c.measurements ? "Tersimpan" : "Atur",
      "settings",
      Gear,
    ],
    ["Pesanan", buyerOrders(c).length, "orders", Package],
    [
      "Percakapan",
      conversations(c, false).reduce((n, t) => n + t.count, 0) + " baru",
      "messages",
      ChatCircleTextIcon,
    ],
    ["Notifikasi", unread + " baru", "inbox", Bell],
    ["Eco-Points", balance(c), "rewards", Leaf],
    [
      "Kredit AI & paket",
      currentPlan(c) === "ultra" ? "Ultra" : state.credits,
      "credits",
      Sparkle,
    ],
    ["Desain tersimpan", state.saved.length, "saved", BookmarkSimple],
    ["Riwayat Studio", state.history.length, "history", ClockCounterClockwise],
    ["Fashion maker", "Malang", "makers", Storefront],
    ["Pusat bantuan", "", "help", Headset],
  ] as const;
  return (
    <>
      <div className="account-intro">
        <Art id="thread" />
        <div>
          <h2>{c.name} · Profil demo</h2>
          <p>
            {currentPlan(c) === "ultra"
              ? "ReWear Ultra"
              : c.plus
                ? "ReWear Plus"
                : "Paket gratis"}
          </p>
        </div>
      </div>
      <div className="list">
        {rows.map(([label, value, view, Icon]) => (
          <Link key={view} href={route(view)}>
            <Icon size={21} aria-hidden />
            {label}
            <span>{value}</span>
            <CaretRight aria-hidden />
          </Link>
        ))}
      </div>
      <Heading>Ganti peran</Heading>
      <nav aria-label="Ganti peran demo" className="list">
        <Link href="/partner">
          <ArrowsLeftRight aria-hidden />
          Fashion Maker
        </Link>
        <Link href="/admin">
          <ArrowsLeftRight aria-hidden />
          Administrator
        </Link>
        <Link href="/demo">Kembali ke pilihan peran</Link>
      </nav>
    </>
  );
}
export function Credits() {
  const { state, c, update, notify } = useCommerce();
  const router = useRouter();
  const params = useSearchParams();
  const makerParam = useMakerParam();
  const plan = currentPlan(c),
    limit = plans[plan].credits;
  async function activate(to: Plan) {
    const id = newId();
    const next = await update((s) => switchPlan(s, plan, to, id, Date.now()));
    notify(
      currentPlan(next.commerce) === to
        ? "Paket demo diperbarui"
        : "Periksa status paket.",
    );
  }
  return (
    <>
      <section className="credit-box">
        <Sparkle size={26} weight="fill" aria-hidden />
        <h2>{limit ? state.credits + " kredit AI" : "ReWear Ultra"}</h2>
        <p>
          {limit
            ? plans[plan].name + " · 1 kredit per konsep"
            : "Konsep tanpa batas selama demo"}
        </p>
        {limit && (
          <Button
            variant="secondary"
            disabled={state.credits >= limit}
            onClick={async () => {
              await update((s) => ({
                ...s,
                credits:
                  currentPlan(s.commerce) === plan
                    ? Math.max(s.credits, limit)
                    : s.credits,
              }));
              notify("Kredit demo diisi ulang");
              if (params.get("from") === "studio")
                router.push(route("studio") + makerParam);
            }}
          >
            Isi ulang gratis hingga {limit} kredit
          </Button>
        )}
      </section>
      <p className="hint">
        Harga per aktivasi demo. Tanpa pembayaran nyata atau perpanjangan
        otomatis. Paket Premium menggunakan kuota ReWear Plus.
      </p>
      <div className="stack">
        {(["free", "premium", "ultra"] as const)
          .filter((k) => k !== plan)
          .map((k) => (
            <Confirm
              key={k}
              title="Ubah paket demo?"
              label={
                k === "free"
                  ? "Kembali ke paket gratis"
                  : k === "premium"
                    ? "Upgrade ke ReWear Plus"
                    : "Aktifkan Ultra"
              }
              confirm="Ubah paket"
              onConfirm={() => activate(k)}
            >
              <p>
                {plans[k].name} · {rupiah(plans[k].price)} ·{" "}
                {plans[k].credits
                  ? plans[k].credits + " kredit"
                  : "Konsep tanpa batas"}
                .{" "}
                {k === "free"
                  ? "Sisa kredit dibatasi sesuai kuota gratis."
                  : "Aktivasi dicatat sebagai transaksi simulasi."}
              </p>
            </Confirm>
          ))}
      </div>
      <Heading>Penggunaan kredit</Heading>
      {state.history.length ? (
        <div className="list">
          {state.history.map((item) => (
            <Link key={item.id} href={route("result", item.id)}>
              <Art snapshot={item} id={item.design} />
              {conceptInfo(item)?.title}
              <span>−1 kredit</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="hint">Belum ada kredit yang digunakan.</p>
      )}
    </>
  );
}
