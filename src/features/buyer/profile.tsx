import { notices } from "@/domain/notices";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/controls";
import { designById } from "@/data/catalog";
import { businessRules } from "@/config/business";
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
    ["Notifikasi", unread + " baru", "inbox", Bell],
    ["Eco-Points", balance(c), "rewards", Leaf],
    ["Kredit AI & paket", state.credits, "credits", Sparkle],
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
          <p>{c.plus ? "ReWear Plus" : "Paket gratis"}</p>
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
  const limit = c.plus ? businessRules.plusCredits : businessRules.freeCredits;
  const other = c.plus ? businessRules.freeCredits : businessRules.plusCredits;
  async function switchPlan() {
    const plus = !c.plus;
    await update((s) =>
      s.commerce.plus === plus
        ? s
        : {
            ...s,
            credits: plus ? other : Math.min(other, s.credits),
            commerce: { ...s.commerce, plus },
          },
    );
    notify("Paket demo diperbarui");
  }
  return (
    <>
      <section className="credit-box">
        <Sparkle size={26} weight="fill" aria-hidden />
        <h2>{state.credits} kredit AI</h2>
        <p>{c.plus ? "ReWear Plus" : "Paket gratis"} · 1 kredit per konsep</p>
        <Button
          variant="secondary"
          disabled={state.credits >= limit}
          onClick={async () => {
            await update((s) => ({
              ...s,
              credits: s.commerce.plus
                ? businessRules.plusCredits
                : businessRules.freeCredits,
            }));
            notify("Kredit demo diisi ulang");
            if (params.get("from") === "studio")
              router.push(route("studio") + makerParam);
          }}
        >
          Isi ulang gratis hingga {limit} kredit
        </Button>
      </section>
      <p className="hint">
        Isi ulang gratis selama demo. Paket {c.plus ? "gratis" : "Plus"}{" "}
        memiliki kuota {other} kredit.
      </p>
      <div className="stack">
        <Confirm
          title="Ubah paket demo?"
          label={c.plus ? "Kembali ke paket gratis" : "Upgrade ke ReWear Plus"}
          confirm="Ubah paket"
          onConfirm={switchPlan}
        >
          <p>
            {c.plus ? "Saldo dibatasi hingga" : "Saldo akan terisi hingga"}{" "}
            {other} kredit. Simulasi tanpa biaya dan perpanjangan otomatis.
          </p>
        </Confirm>
      </div>
      <Heading>Penggunaan kredit</Heading>
      {state.history.length ? (
        <div className="list">
          {state.history.map((item) => (
            <Link key={item.id} href={route("result", item.id)}>
              <Art id={item.design} />
              {designById(item.design)?.title}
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
