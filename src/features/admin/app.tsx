"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandLink } from "@/components/layouts/app-frame";
import { BuyerProvider } from "../buyer/state";
import { perspectives } from "@/data/seed";
import { activity, ledger } from "@/domain/analytics";
import { conceptInfo, customers } from "@/domain/platform";
import { makerName, orderCode } from "@/domain/commerce";
import { makers } from "@/data/catalog";
import { ClockContext, path, useAdmin, Empty } from "./shared";
import * as I from "./icons";
import { Dashboard, Impact } from "./dashboard";
import { Finance, Products, Promotions } from "./finance";
import { Quality } from "./quality";
import { Orders } from "./operations";
import { Templates } from "./templates";
import { People } from "./management";
import { Inbox, Settings } from "./system";

const pages = {
  overview: ["Ringkasan bisnis", I.SquaresFour],
  orders: ["Pesanan", I.Package],
  quality: ["Mutu & sengketa", I.ShieldCheck],
  buyers: ["Buyer", I.Users],
  makers: ["Fashion Maker", I.Storefront],
  templates: ["Template desain", I.TShirt],
  finance: ["Keuangan & escrow", I.Wallet],
  analytics: ["Analitik pendapatan", I.ChartLineUp],
  subscriptions: ["Langganan & AI", I.Sparkle],
  promotions: ["Promosi", I.Megaphone],
  impact: ["Dampak sirkular", I.Leaf],
  inbox: ["Notifikasi", I.Bell],
  settings: ["Pengaturan", I.Gear],
} as const;
type View = keyof typeof pages;
const sections: [string, View[]][] = [
  ["", ["overview"]],
  ["Operasional", ["orders", "quality"]],
  ["Pengelolaan", ["buyers", "makers", "templates"]],
  ["Bisnis", ["finance", "analytics", "subscriptions", "promotions", "impact"]],
  ["Platform", ["inbox", "settings"]],
];
function Search() {
  const { s, p, c, params } = useAdmin();
  const dialog = useRef<HTMLDialogElement>(null),
    [q, set] = useState("");
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dialog.current?.showModal();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    dialog.current?.close();
  }, [params]);
  const rows = [
    ...Object.entries(pages).map(
      ([view, [label]]) => [view, "", label] as const,
    ),
    ...c.orders.map(
      (o) =>
        [
          "orders",
          o.id,
          orderCode(o.id) +
            " · " +
            conceptInfo(o.concept).title +
            " · " +
            o.buyerName,
        ] as const,
    ),
    ...customers(s).map((b) => ["buyers", b.id, b.name] as const),
    ...makers.map((m) => ["makers", m.id, makerName(c, m.id)!] as const),
    ...p.templates.map((t) => ["templates", t.id, t.title] as const),
    ...c.tickets.map((t) => ["quality", t.id, t.message] as const),
    ...ledger(c).map((e) => ["finance", e.id, e.label] as const),
  ]
    .filter((r) => r.join(" ").toLowerCase().includes(q.toLowerCase().trim()))
    .slice(0, 30);
  return (
    <>
      <button
        className="adm-search"
        aria-label="Cari pesanan, mitra, buyer… ⌘ K"
        aria-keyshortcuts="Control+k Meta+k"
        onClick={() => dialog.current?.showModal()}
      >
        <I.MagnifyingGlass />
        <span>Cari pesanan, mitra, buyer…</span>
        <kbd aria-hidden>⌘ K</kbd>
      </button>
      <dialog className="adm-find" aria-label="Pencarian global" ref={dialog}>
        <div className="adm-line">
          <input
            type="search"
            placeholder="Cari di seluruh platform"
            aria-label="Cari di seluruh platform"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <button aria-label="Tutup" onClick={() => dialog.current?.close()}>
            <I.X />
          </button>
        </div>
        {rows.map(([view, id, label]) => (
          <Link
            key={view + id}
            href={path(view, id)}
            onClick={() => dialog.current?.close()}
          >
            {label}
            <small>{pages[view as View][0]}</small>
          </Link>
        ))}
        {!rows.length && <Empty />}
      </dialog>
    </>
  );
}
function Content({ view }: { view: View }) {
  switch (view) {
    case "overview":
    case "analytics":
      return <Dashboard report={view === "analytics"} />;
    case "orders":
      return <Orders />;
    case "quality":
      return <Quality />;
    case "buyers":
    case "makers":
      return <People maker={view === "makers"} />;
    case "templates":
      return <Templates />;
    case "finance":
      return <Finance />;
    case "subscriptions":
      return <Products />;
    case "promotions":
      return <Promotions />;
    case "impact":
      return <Impact />;
    case "inbox":
      return <Inbox />;
    case "settings":
      return <Settings />;
  }
}
function Shell() {
  const { params, p, c } = useAdmin(),
    name = params.get("view") ?? "overview";
  const view = Object.hasOwn(pages, name) ? (name as View) : "overview";
  const [compact, toggle] = useState(false),
    mobile = useRef<HTMLDialogElement>(null);
  const [title] = pages[view],
    unread = activity(c).filter((a) => !p.read.includes(a.key)).length;
  useEffect(() => {
    mobile.current?.close();
    document.title = title + " · Admin ReWear.id";
    window.scrollTo(0, 0);
  }, [params, title]);
  function nav(reduced: boolean) {
    return (
      <nav aria-label="Menu administrator">
        {sections.map(([group, items]) => (
          <div key={group}>
            {group && !reduced && <small>{group}</small>}
            {items.map((key) => {
              const [label, Icon] = pages[key];
              return (
                <Link
                  key={key}
                  href={path(key)}
                  title={label}
                  aria-label={reduced ? label : undefined}
                  aria-current={key === view ? "page" : undefined}
                  onClick={() => mobile.current?.close()}
                >
                  <Icon weight={key === view ? "fill" : "regular"} />
                  {!reduced && (key === "overview" ? "Ringkasan" : label)}
                  {!reduced &&
                    key === "quality" &&
                    c.tickets.some(
                      (t) => t.updates?.at(-1)?.status !== "closed",
                    ) && (
                      <b aria-hidden>
                        {
                          c.tickets.filter(
                            (t) => t.updates?.at(-1)?.status !== "closed",
                          ).length
                        }
                      </b>
                    )}
                </Link>
              );
            })}
          </div>
        ))}
        <Link
          href="/demo"
          aria-label="Pilihan peran"
          title="Pilihan peran"
          className="adm-return"
        >
          <I.ArrowsLeftRight />
          {!reduced && "Pilihan peran"}
        </Link>
      </nav>
    );
  }
  return (
    <div className={"adm-layout" + (compact ? " compact" : "")}>
      <aside>
        <BrandLink />
        {nav(compact)}
      </aside>
      <dialog className="adm-drawer" ref={mobile} aria-label="Navigasi">
        <div className="adm-line">
          <BrandLink />
          <button
            aria-label="Tutup menu"
            onClick={() => mobile.current?.close()}
          >
            <I.X />
          </button>
        </div>
        {nav(false)}
      </dialog>
      <div className="adm-work">
        <header>
          <button
            className="adm-wide"
            aria-label="Ciutkan atau perluas menu"
            aria-expanded={!compact}
            onClick={() => toggle(!compact)}
          >
            <I.Sidebar />
          </button>
          <button
            className="adm-small"
            aria-label="Buka menu"
            onClick={() => mobile.current?.showModal()}
          >
            <I.List />
          </button>
          <div className="adm-crumb">
            <span>Administrator</span>
            <I.CaretRight />
            {view === "overview" ? "Ringkasan" : title}
          </div>
          <div className="adm-mobile-logo">
            <BrandLink />
          </div>
          <Search />
          <Link
            className="adm-bell"
            href={path("inbox")}
            aria-label="Buka notifikasi"
          >
            <I.Bell />
            {!!unread && <i />}
          </Link>
          <Link
            href={path("settings")}
            className="adm-profile"
            title="Profil administrator"
          >
            <b>AD</b>
            <span>
              {perspectives.admin.identity}
              <small>Administrator</small>
            </span>
            <i className="sr-only">Buka pengaturan administrator</i>
            <I.CaretDown />
          </Link>
        </header>
        <main key={params.toString()}>
          <div className="adm-heading">
            <h1>{title}</h1>
            <span className="adm-demo">Demo lokal</span>
          </div>
          <Content view={view} />
        </main>
      </div>
    </div>
  );
}
function Workspace() {
  const { s } = useAdmin();
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const latest = Math.max(
    now,
    s.commerce.platform!.created,
    ...activity(s.commerce).map((e) => e.at),
  );
  return (
    <ClockContext.Provider value={latest}>
      <Shell />
    </ClockContext.Provider>
  );
}
export function CommandCenter() {
  return (
    <BuyerProvider loading="Menyiapkan ruang kerja…">
      <Workspace />
    </BuyerProvider>
  );
}
