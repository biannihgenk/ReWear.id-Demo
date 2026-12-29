"use client";
import { Messages } from "../commerce/messages";
import { Consult } from "../commerce/consult";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { BrandLink } from "@/components/layouts/app-frame";
import { BuyerProvider, useBuyer } from "./state";
import { route, useMakerParam } from "./shared";
import { Marketplace } from "../commerce/market";
import { Orders } from "../commerce/order-list";
import { Tracking } from "../commerce/orders";
import { CheckoutPage } from "../commerce/checkout";
import { Settings, Help, Rewards } from "../commerce/account";
import { currentPlan, paused } from "@/domain/platform";
import { notices } from "@/domain/notices";
import { Inbox } from "../business/inbox";
import { Home } from "./home";
import { Catalog, Detail, Library } from "./catalog";
import { Studio, Result } from "./studio";
import { Account, Credits } from "./profile";
import {
  ArrowLeft,
  Bell,
  BookmarkSimple,
  House,
  Sparkle,
  Compass,
  UserCircle,
  ClockCounterClockwise,
} from "./icons";

const tabs = [
  ["home", "Beranda", House],
  ["discover", "Inspirasi", Compass],
  ["studio", "Studio AI", Sparkle],
  ["saved", "Koleksi", BookmarkSimple],
  ["profile", "Profil", UserCircle],
] as const;
const titles = {
  home: "Beranda",
  discover: "Inspirasi",
  detail: "Detail template",
  messages: "Percakapan",
  chat: "Chat pesanan",
  consult: "Konsultasi",
  studio: "Studio AI",
  saved: "Koleksi",
  history: "Riwayat desain",
  result: "Hasil Studio",
  profile: "Profil",
  credits: "Kredit AI",
  makers: "Fashion maker",
  maker: "Profil penjahit",
  checkout: "Checkout",
  confirmation: "Konfirmasi",
  orders: "Pesanan",
  order: "Detail pesanan",
  settings: "Profil & ukuran",
  inbox: "Notifikasi",
  rewards: "Eco-Points",
  help: "Pusat bantuan",
};
type View = keyof typeof titles;
function Content({ view, id }: { view: View; id: string }) {
  switch (view) {
    case "home":
      return <Home />;
    case "discover":
      return <Catalog />;
    case "detail":
      return <Detail id={id} />;
    case "chat":
      return <Consult key={id} id={id} chat />;
    case "messages":
      return <Messages />;
    case "consult":
      return <Consult id={id} />;
    case "studio":
      return <Studio />;
    case "saved":
    case "history":
      return <Library history={view === "history"} />;
    case "result":
      return <Result id={id} />;
    case "credits":
      return <Credits />;
    case "makers":
    case "maker":
      return <Marketplace id={view === "maker" ? id : ""} />;
    case "checkout":
    case "confirmation":
      return <CheckoutPage id={id} />;
    case "orders":
      return <Orders />;
    case "order":
      return <Tracking id={id} />;
    case "settings":
      return <Settings />;
    case "inbox":
      return <Inbox />;
    case "rewards":
      return <Rewards />;
    case "help":
      return <Help id={id} />;
    case "profile":
      return <Account />;
  }
}
function Shell() {
  const params = useSearchParams();
  const name = params.get("view") ?? "home";
  const view = Object.hasOwn(titles, name) ? (name as View) : "home";
  const id = params.get("id") ?? "";
  const { state } = useBuyer();
  const active =
    (
      {
        detail: "discover",
        history: "saved",
        result: "studio",
        credits: "profile",
        makers: "home",
        maker: "home",
        settings: "profile",
        rewards: "profile",
        messages: "profile",
        chat: "profile",
        inbox: "profile",
        help: "profile",
        orders: "profile",
        order: "profile",
        checkout: "studio",
        confirmation: "studio",
      } as Record<string, string>
    )[view] ?? view;
  const makerParam = useMakerParam();
  const home = view === "home";
  const concept = params.get("concept");
  const studioTools = [
    "discover",
    "studio",
    "saved",
    "history",
    "result",
    "detail",
  ].includes(view);
  const unread = notices(state.commerce).some(
    (e) => !state.commerce.read.includes(e.key),
  );
  const back = new URLSearchParams(params.get("back") ?? "");
  function previousPage() {
    if (view === "detail" && params.get("from") === "studio")
      return route("studio") + makerParam;
    if (view === "discover" && makerParam) return route("studio") + makerParam;
    if (view === "detail")
      return back.get("view") === "discover"
        ? "/buyer?" + back.toString()
        : route("discover");
    if (view === "maker" && back.get("view") === "makers")
      return "/buyer?" + back.toString();
    if (view === "maker")
      return (
        route("makers") +
        (concept ? "&concept=" + encodeURIComponent(concept) : "")
      );
    if (view === "makers" && concept) return route("result", concept);
    if (view === "checkout") {
      const draft = state.commerce.drafts.find((item) => item.id === id);
      return draft
        ? route("maker", draft.makerId) + "&concept=" + draft.conceptId
        : route("orders");
    }
    if (view === "order" || view === "confirmation") return route("orders");
    if (view === "settings" && params.get("checkout"))
      return route("checkout", params.get("checkout")!);
    if (view === "help" && id) return route("order", id);
    if (["rewards", "settings", "orders", "help", "inbox"].includes(view))
      return route("profile");
    if (view === "chat") return route("messages");
    if (view === "messages") return route("orders");
    if (view === "consult") return route("result", id);
    if (view === "result") return route("history");
    if (view === "credits" && params.get("from") === "studio")
      return route("studio") + makerParam;
    if (view === "credits") return route("profile");
    return route("home");
  }
  useEffect(() => {
    document.title = titles[view] + " · ReWear.id";
    window.scrollTo(0, 0);
  }, [view, id]);
  return (
    <>
      <header className="buyer-head">
        {home ? (
          <BrandLink />
        ) : (
          <div className="back-title">
            <Link
              aria-label="Kembali"
              className="icon-link"
              href={previousPage()}
            >
              <ArrowLeft size={22} />
            </Link>
            <h1>{titles[view]}</h1>
          </div>
        )}
        <div className="tools">
          {(home || studioTools) && (
            <Link
              className="balance"
              href={
                route("credits") +
                (view === "studio" ? "&from=studio" + makerParam : "")
              }
              aria-label={
                currentPlan(state.commerce) === "ultra"
                  ? "Paket Ultra"
                  : state.credits + " kredit AI"
              }
            >
              <span>
                <Sparkle size={16} weight="fill" aria-hidden />
                {currentPlan(state.commerce) === "ultra"
                  ? "Ultra"
                  : state.credits + " kredit"}
              </span>
            </Link>
          )}
          {studioTools ? (
            <Link
              href={route("history")}
              className="icon-link"
              aria-label="Riwayat desain"
            >
              <ClockCounterClockwise size={23} />
            </Link>
          ) : (
            view !== "inbox" && (
              <Link
                href={route("inbox")}
                aria-label="Notifikasi"
                className="icon-link"
                data-new={unread}
              >
                <Bell size={23} />
              </Link>
            )
          )}
        </div>
      </header>
      <main key={view + id}>
        {paused(state.commerce) && (
          <p className="hint" role="status">
            Akun dijeda. Studio dan pembelian baru dinonaktifkan. Pesanan
            berjalan tetap bisa diselesaikan.
          </p>
        )}
        {paused(state.commerce) &&
        ["checkout", "studio", "credits"].includes(view) ? (
          <Link className="action" href={route("help")}>
            Buka pusat bantuan
          </Link>
        ) : (
          <Content view={view} id={id} />
        )}
      </main>
      <nav aria-label="Navigasi Buyer" className="dock">
        {tabs.map(([key, label, Icon]) => (
          <Link
            key={key}
            aria-current={key === active ? "page" : undefined}
            href={route(key)}
          >
            <span>
              <Icon
                weight={key === active ? "fill" : "regular"}
                size={24}
                aria-hidden
              />
            </span>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
export function BuyerApp() {
  return (
    <BuyerProvider>
      <Shell />
    </BuyerProvider>
  );
}
