import { plans, businessRules } from "../config/business.ts";
import { day } from "../domain/business.ts";
import type { Buyer } from "../domain/buyer.ts";
import { primaryBuyer } from "../domain/commerce.ts";
import {
  templates,
  validPlatform,
  type Platform,
  type Sale,
  type Customer,
} from "../domain/platform.ts";
import { makers } from "./catalog.ts";
export function initializePlatform(s: Buyer | null, now: number): Buyer | null {
  if (!s) return null;
  const c = s.commerce;
  if (c.platform !== undefined) return validPlatform(c.platform) ? s : null;
  const list = templates(c);
  const ids = [...new Set([primaryBuyer, ...c.orders.map((o) => o.buyerId)])];
  const sales: Sale[] = [];
  const buyers = ids.map((id, i): Customer => {
    const orders = c.orders.filter((o) => o.buyerId === id);
    const plan =
      i === 0
        ? c.plus
          ? "premium"
          : "free"
        : i === 3
          ? "ultra"
          : i === 2 || i === 7
            ? "premium"
            : "free";
    const name = i === 0 ? c.name : (orders[0]?.buyerName ?? "Buyer");
    const first =
      Math.min(now - day, ...orders.map((o) => o.concept.created)) - day;
    if (plan !== "free")
      sales.push({
        id: "sub-" + id,
        buyer: id,
        at: first,
        kind: "subscription",
        amount: plans[plan].price,
        product: plan,
        title: plans[plan].name,
      });
    const owned = i
      ? new Set(orders.map((o) => o.concept.design))
      : new Set(s.owned);
    for (const t of list.filter((t) => t.price && owned.has(t.id)))
      sales.push({
        id: "tpl-" + id + "-" + t.id,
        buyer: id,
        at: first + 3600000,
        kind: "template",
        amount: t.price,
        product: t.id,
        title: t.title,
      });
    return {
      id,
      name,
      paused: false,
      plan,
      credits: i
        ? Math.max(0, (plans[plan].credits ?? orders.length) - orders.length)
        : s.credits,
    };
  });
  const p: Platform = {
    version: 1,
    created: now,
    buyers,
    sales,
    templates: list,
    curation: Object.fromEntries(
      makers.map((m) => [m.id, m.id === "budi" ? "pending" : "verified"]),
    ),
    secondaryPromo: {
      id: "promo-sari",
      maker: "sari",
      at: now - day,
      until: now + (businessRules.promotionDays - 1) * day,
      amount: businessRules.promotionPrice,
    },
    flags: [],
    hidden: [],
    read: [],
    audit: [],
  };
  return { ...s, commerce: { ...c, platform: p } };
}
