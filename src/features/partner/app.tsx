"use client";
import { Messages, MessagesLink } from "../commerce/messages";
import { Consult } from "../commerce/consult";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { WalletIcon } from "@phosphor-icons/react/dist/csr/Wallet";
import { BrandLink } from "@/components/layouts/app-frame";
import { business } from "@/domain/business";
import { notices } from "@/domain/notices";
import { primaryMaker } from "@/domain/commerce";
import { useStudio } from "../business/shared";
import { Profile, Settings, WorkEditor } from "../business/profile";
import { Wallet, Transaction, Growth } from "../business/money";
import { Reviews } from "../business/reputation";
import { Tickets } from "../business/tickets";
import { Inbox } from "../business/inbox";
import { makerOrders } from "@/domain/partner";
import { BuyerProvider } from "../buyer/state";
import { ArrowLeft, Bell, House, Package, UserCircle } from "../buyer/icons";
import { useCommerce } from "../commerce/common";
import { Guide } from "./access";
import { Dashboard, OrderList } from "./dashboard";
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
  const requested = params.get("view") ?? "home";
  const screen = Object.hasOwn(titles, requested)
    ? (requested as Screen)
    : "home";
  const maker = useStudio();
  const orders = makerOrders(c, primaryMaker).reverse();
  const order = orders.find((o) => o.id === id);
  const unread = notices(c, true).some(
    (n) => !business(c).partnerRead.includes(n.key),
  );
  const previous: Partial<Record<Screen, Screen>> = {
    settings: "profile",
    reviews: "profile",
    work: "profile",
    tickets: "profile",
    transaction: "wallet",
    guide: "profile",
    messages: "orders",
    chat: "messages",
    consult: "messages",
    order: "orders",
    tech: "order",
    check: "order",
  };
  const back = previous[screen] ?? "home";
  const active =
    back === "profile"
      ? "profile"
      : screen === "transaction"
        ? "wallet"
        : ["messages", "chat", "consult", "tech", "check", "order"].includes(
              screen,
            )
          ? "orders"
          : screen;
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = titles[screen] + " · Mitra ReWear.id";
  }, [screen, id]);
  function content() {
    switch (screen) {
      case "messages":
        return <Messages partner />;
      case "chat":
        return <Consult key={id} id={id} partner chat />;
      case "consult":
        return <Consult id={id} partner />;
      case "home":
        return (
          <>
            <MessagesLink partner />
            <Dashboard maker={maker} orders={orders} />
          </>
        );
      case "orders":
        return <OrderList maker={maker} orders={orders} />;
      case "profile":
        return <Profile />;
      case "updates":
        return <Inbox partner />;
      case "guide":
        return <Guide />;
      case "settings":
        return <Settings />;
      case "work":
        return <WorkEditor id={id} />;
      case "transaction":
        return <Transaction id={id} />;
      case "growth":
        return <Growth />;
      case "reviews":
        return <Reviews partner />;
      case "tickets":
        return <Tickets partner id={id} />;
      case "wallet":
        return <Wallet />;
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
        {screen === "home" ? (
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
        {screen !== "updates" && (
          <Link
            className="icon-link"
            href={path("updates")}
            aria-label="Notifikasi"
            data-new={unread}
          >
            <Bell size={23} />
          </Link>
        )}
      </header>
      <main key={screen + id + maker.id}>{content()}</main>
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
