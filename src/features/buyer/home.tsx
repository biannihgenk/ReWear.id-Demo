import { conceptInfo } from "@/domain/platform";
import { useStudio } from "../business/shared";
import { closed, buyerOrders } from "@/domain/commerce";
import Link from "next/link";
import { recommend } from "@/domain/buyer";
import { verified, visible } from "@/domain/platform";
import { stories } from "@/data/editorial";
import { looks } from "@/data/catalog";
import { MakerRow } from "../commerce/market";
import { OrderRow } from "../commerce/common";
import { useBuyer } from "./state";
import { Art, Heading, DesignCard, route } from "./shared";
import {
  CaretRight,
  Sparkle,
  Package,
  Storefront,
  MapPin,
  ArrowRight,
} from "./icons";

export function Home() {
  const { state } = useBuyer();
  const studio = useStudio();
  const mine = buyerOrders(state.commerce);
  const active =
    mine.find((o) => o.status === "inspection") ?? mine.find((o) => !closed(o));
  const latest = state.history[0];
  return (
    <>
      <div className="greeting">
        <h1>Halo, {state.commerce.name}!</h1>
        <Link href={route("makers")}>
          <MapPin weight="fill" aria-hidden />
          Malang
        </Link>
      </div>
      <section className="hero">
        <Art id="hero" wide />
        <div>
          <h2>
            Baju lama,
            <br />
            cerita baru.
          </h2>
          <Link href={route("studio")}>
            <Sparkle weight="fill" size={18} aria-hidden />
            Mulai Studio AI
          </Link>
        </div>
      </section>
      <div className="quick-links">
        <Link href={route("makers")}>
          <Storefront size={20} />
          Cari penjahit
        </Link>
        <Link href={route("orders")}>
          <Package size={20} />
          Pesanan
        </Link>
      </div>
      {active && <OrderRow order={active} />}
      {latest && (
        <Link className="resume" href={route("result", latest.id)}>
          <Art snapshot={latest} id={latest.design} />
          <span>
            Desain terakhirmu<strong>{conceptInfo(latest)?.title}</strong>
          </span>
          <CaretRight aria-hidden />
        </Link>
      )}
      <section>
        <Heading to={route("discover")}>Pilihan untukmu</Heading>
        <div className="rail">
          {recommend(
            state.history,
            visible(state).filter((t) => t.published),
          ).map((item) => (
            <DesignCard key={item.id} item={item} />
          ))}
        </div>
      </section>
      <section>
        <Heading to={route("discover") + "&mode=looks"}>Inspirasi gaya</Heading>
        <div className="tiles">
          {looks
            .filter((id) =>
              visible(state).some((t) => t.id === id && t.published),
            )
            .sort(
              (a, b) =>
                Number(b === latest?.design) - Number(a === latest?.design) ||
                Number(state.saved.includes(b)) -
                  Number(state.saved.includes(a)),
            )
            .slice(0, 2)
            .map((id) => (
              <Link key={id} href={route("detail", id)}>
                <Art id={"look-" + id} />
                <strong>
                  {stories[id]?.title}
                  <ArrowRight aria-hidden />
                </strong>
              </Link>
            ))}
        </div>
      </section>
      <section>
        <Heading to={route("makers")}>Penjahit pilihan</Heading>
        {verified(state.commerce, studio.id) ? (
          <MakerRow maker={studio} />
        ) : (
          <Link className="action" href={route("makers")}>
            Jelajahi penjahit lokal
          </Link>
        )}
      </section>
    </>
  );
}
