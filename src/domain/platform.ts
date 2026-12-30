import { plans, type Plan } from "../config/business.ts";
import {
  catalog,
  type Design,
  materials,
  styles,
  makers,
} from "../data/catalog.ts";
import type { Buyer, Photo } from "./buyer.ts";
import type { Commerce, Order } from "./commerce.ts";

export type Template = Design & {
  preview?: Photo;
  published: boolean;
  revision: number;
};
export type Customer = {
  id: string;
  name: string;
  paused: boolean;
  plan: Plan;
  credits: number;
};
export type Curation = "pending" | "verified" | "revision" | "rejected";
export const curationLabels = {
  pending: "Menunggu kurasi",
  verified: "Terverifikasi",
  revision: "Perlu revisi",
  rejected: "Ditolak",
};
export type Sale = {
  id: string;
  buyer: string;
  at: number;
  amount: number;
  product: string;
  kind: "subscription" | "template";
  title: string;
};
export type Log = {
  id: string;
  entity: string;
  ref: string;
  action: string;
  reason: string;
  at: number;
  actor: string;
};
export type Platform = {
  catalogEdition?: 7;
  version: 1;
  created: number;
  buyers: Customer[];
  templates: Template[];
  sales: Sale[];
  curation: Record<string, Curation>;
  flags: string[];
  hidden: string[];
  read: string[];
  audit: Log[];
  secondaryPromo: {
    id: string;
    maker: string;
    at: number;
    until: number;
    amount: number;
  };
};
export const platform = (c: Commerce) => {
  if (!c.platform) throw Error("Missing platform");
  return c.platform;
};
export const currentPlan = (c: Commerce): Plan =>
  c.platform?.buyers[0]?.plan ?? (c.plus ? "premium" : "free");
export const paused = (c: Commerce) => !!c.platform?.buyers[0]?.paused;
export const verified = (c: Commerce, id: string) =>
  !c.platform || c.platform.curation[id] === "verified";
export const templates = (c: Commerce): Template[] =>
  c.platform?.templates ??
  catalog.map((item) => ({ ...item, published: true, revision: 0 }));
export const findTemplate = (c: Commerce, id: string) =>
  templates(c).find((t) => t.id === id);
export const visible = (s: Buyer) =>
  templates(s.commerce).filter((t) => t.published || s.owned.includes(t.id));
export const conceptInfo = (concept: Order["concept"]): Design =>
  concept.spec ?? catalog.find((t) => t.id === concept.design)!;
export function customers(s: Buyer) {
  return platform(s.commerce).buyers.map((b, i) =>
    i ? b : { ...b, name: s.commerce.name, credits: s.credits },
  );
}
export function validTemplate(t: Template) {
  return (
    !!t &&
    typeof t.id === "string" &&
    (catalog.some((i) => i.id === t.id) ||
      /^custom-[a-f0-9-]{36}$/.test(t.id)) &&
    typeof t.title === "string" &&
    !!t.title.trim() &&
    t.title.length <= 65 &&
    typeof t.detail === "string" &&
    !!t.detail.trim() &&
    t.detail.length <= 600 &&
    styles.includes(t.style) &&
    materials.includes(t.material) &&
    catalog.some((i) => i.category === t.category) &&
    Number.isSafeInteger(t.price) &&
    t.price >= 0 &&
    t.price <= 10000000 &&
    typeof t.published === "boolean" &&
    Number.isSafeInteger(t.revision) &&
    (t.preview
      ? t.preview.source instanceof Blob &&
        t.preview.source.type === "image/jpeg"
      : catalog.some((i) => i.id === t.id))
  );
}
export function validTime(at: unknown): at is number {
  return (
    typeof at === "number" &&
    Number.isSafeInteger(at) &&
    Number.isFinite(new Date(at).getTime())
  );
}
export function validPlatform(p: Platform) {
  const unique = (a: { id: string }[]) =>
    Array.isArray(a) &&
    a.every((x) => typeof x?.id === "string" && x.id) &&
    a.length === new Set(a.map((x) => x.id)).size;
  return (
    p?.version === 1 &&
    validTime(p.created) &&
    unique(p.templates) &&
    p.templates.every(validTemplate) &&
    unique(p.buyers) &&
    p.buyers[0]?.id === "demo-buyer" &&
    p.buyers.every(
      (b) =>
        typeof b.name === "string" &&
        typeof b.paused === "boolean" &&
        Object.hasOwn(plans, b.plan) &&
        Number.isSafeInteger(b.credits) &&
        b.credits >= 0,
    ) &&
    unique(p.sales) &&
    p.sales.every(
      (s) =>
        Number.isSafeInteger(s.amount) &&
        s.amount >= 0 &&
        validTime(s.at) &&
        typeof s.title === "string" &&
        p.buyers.some((b) => s.buyer === b.id) &&
        (s.kind === "subscription"
          ? Object.hasOwn(plans, s.product)
          : s.kind === "template" &&
            p.templates.some((t) => t.id === s.product)),
    ) &&
    unique(p.audit) &&
    p.audit.every(
      (l) =>
        validTime(l.at) &&
        typeof l.ref === "string" &&
        typeof l.actor === "string" &&
        typeof l.entity === "string" &&
        typeof l.action === "string" &&
        typeof l.reason === "string",
    ) &&
    makers.every((m) =>
      Object.hasOwn(curationLabels, p.curation?.[m.id] ?? ""),
    ) &&
    [p.hidden, p.flags, p.read].every(
      (list) => Array.isArray(list) && list.every((x) => typeof x === "string"),
    ) &&
    validTime(p.secondaryPromo?.until) &&
    validTime(p.secondaryPromo.at) &&
    p.secondaryPromo.at < p.secondaryPromo.until &&
    typeof p.secondaryPromo.id === "string" &&
    !!p.secondaryPromo.id &&
    p.secondaryPromo.maker === "sari" &&
    Number.isSafeInteger(p.secondaryPromo.amount) &&
    p.secondaryPromo.amount > 0
  );
}
function purchase(
  s: Buyer,
  sale: Sale,
  replace: Partial<Platform>,
  fields: Partial<Buyer>,
  plus = s.commerce.plus,
): Buyer {
  const c = s.commerce,
    p = platform(c);
  if (
    !validTime(sale.at) ||
    paused(c) ||
    !sale.id ||
    p.sales.some((x) => x.id === sale.id)
  )
    return s;
  return {
    ...s,
    ...fields,
    commerce: {
      ...c,
      plus,
      platform: { ...p, ...replace, sales: [sale, ...p.sales] },
    },
  };
}
export function buyTemplate(s: Buyer, t: Template, id: string, at: number) {
  const p = platform(s.commerce),
    item = p.templates.find((x) => x.id === t.id);
  if (
    !item?.published ||
    item.revision !== t.revision ||
    !item.price ||
    s.owned.includes(t.id) ||
    p.sales.some(
      (x) =>
        x.kind === "template" &&
        x.product === t.id &&
        x.buyer === p.buyers[0]!.id,
    )
  )
    return s;
  return purchase(
    s,
    {
      id,
      at,
      amount: item.price,
      kind: "template",
      product: item.id,
      title: item.title,
      buyer: p.buyers[0]!.id,
    },
    {},
    { owned: [...s.owned, t.id], saved: [...new Set([...s.saved, t.id])] },
  );
}
export function switchPlan(
  s: Buyer,
  from: Plan,
  to: Plan,
  id: string,
  at: number,
) {
  const p = platform(s.commerce),
    plan = plans[to];
  if (currentPlan(s.commerce) !== from || to === from || !plan) return s;
  return purchase(
    s,
    {
      id,
      at,
      kind: "subscription",
      product: to,
      amount: plan.price,
      title: plan.name,
      buyer: p.buyers[0]!.id,
    },
    { buyers: p.buyers.map((b, i) => (i ? b : { ...b, plan: to })) },
    {
      credits:
        to === "free"
          ? Math.min(s.credits, plans.free.credits)
          : (plan.credits ?? s.credits),
    },
    to !== "free",
  );
}
