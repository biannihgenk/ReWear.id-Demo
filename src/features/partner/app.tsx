"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { WalletIcon } from "@phosphor-icons/react/dist/csr/Wallet";
import { BrandLink } from "@/components/layouts/app-frame";
import { makerById } from "@/data/catalog";
import { makerOrders, needsWork } from "@/domain/partner";
import { BuyerProvider } from "../buyer/state";
import { ArrowLeft, Bell, House, Package, UserCircle } from "../buyer/icons";
import { useCommerce } from "../commerce/common";
import { Login, Verify, Guide } from "./access";
import { Dashboard, OrderList, Profile, Wallet } from "./dashboard";
import { Detail, CheckFabric } from "./operations";
import { TechPack } from "./tech";
import { path, titles, type Screen } from "./shared";

const tabs = [
  ["home", House],
  ["orders", Package],
  ["wallet", WalletIcon],
  ["profile", UserCircle],
] as const;
function Portal() {
  const { c } = useCommerce();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const requested = params.get("view") ?? (c.portal?.active ? "home" : "login");
  const view = Object.hasOwn(titles, requested)
    ? (requested as Screen)
    : "home";
  const screen: Screen =
    view === "login" || view === "join"
      ? view
      : !c.portal
        ? "login"
        : !c.portal.active
          ? "verify"
          : view;
  const maker =
    makerById(c.portal?.makerId ?? c.orders[0]?.makerId ?? "perca") ??
    makerById("perca")!;
  const orders = makerOrders(c, maker.id);
  const order = orders.find((o) => o.id === id);
  const access = ["login", "join", "verify"].includes(screen);
  const back: Screen = access
    ? "login"
    : screen === "order"
      ? "orders"
      : screen === "tech" || screen === "check"
        ? "order"
        : screen === "guide"
          ? "profile"
          : "home";
  const active =
    screen === "guide"
      ? "profile"
      : ["order", "tech", "check", "updates"].includes(screen)
        ? "orders"
        : screen;
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = titles[screen] + " · Mitra ReWear.id";
  }, [screen, id]);
  function content() {
    switch (screen) {
      case "login":
      case "join":
        return <Login selected={maker} join={screen === "join"} />;
      case "verify":
        return <Verify maker={maker} join={params.has("join")} />;
      case "home":
        return <Dashboard maker={maker} orders={orders} />;
      case "orders":
      case "updates":
        return (
          <OrderList
            maker={maker}
            orders={orders}
            updates={screen === "updates"}
          />
        );
      case "profile":
        return <Profile maker={maker} />;
      case "wallet":
        return <Wallet orders={orders} />;
      case "guide":
        return <Guide />;
      default:
        if (!order)
          return (
            <div className="empty">
              <p>Pesanan tidak tersedia untuk {maker.name}.</p>
              <Link className="action" href={path("profile")}>
                Periksa profil mitra
              </Link>
            </div>
          );
        if (
          screen === "tech" &&
          order.status !== "paid" &&
          order.status !== "rejected"
        )
          return <TechPack order={order} />;
        if (
          screen === "check" &&
          ["received", "revision"].includes(order.status)
        )
          return <CheckFabric order={order} />;
        return <Detail order={order} />;
    }
  }
  return (
    <>
      <header className="buyer-head">
        {screen === "home" || screen === "login" ? (
          <>
            <BrandLink />
            <span className="p-tag">Mitra</span>
          </>
        ) : (
          <div className="back-title">
            <Link
              className="icon-link"
              aria-label="Kembali"
              href={path(back, back === "order" ? id : undefined)}
            >
              <ArrowLeft size={22} />
            </Link>
            <h1>{titles[screen]}</h1>
          </div>
        )}
        {!access && screen !== "updates" && (
          <Link
            className="icon-link"
            href={path("updates")}
            aria-label="Perlu perhatian"
            data-new={orders.some(needsWork)}
          >
            <Bell size={23} />
          </Link>
        )}
      </header>
      <main key={screen + id + maker.id} className={access ? "p-access" : ""}>
        {content()}
      </main>
      {!access && (
        <nav aria-label="Navigasi mitra" className="dock">
          {tabs.map(([key, Icon]) => (
            <Link
              key={key}
              aria-current={active === key ? "page" : undefined}
              href={path(key)}
            >
              <span>
                <Icon
                  weight={active === key ? "fill" : "regular"}
                  size={24}
                  aria-hidden
                />
              </span>
              {titles[key]}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
export function PartnerApp() {
  return (
    <BuyerProvider loading="Menyiapkan portal mitra…">
      <Portal />
    </BuyerProvider>
  );
}
