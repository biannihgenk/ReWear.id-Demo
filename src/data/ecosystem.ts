import { seedConversations } from "./conversations.ts";
import {
  initialBuyer,
  restoreBuyer,
  type Buyer,
  type Concept,
} from "../domain/buyer.ts";
import {
  beginCheckout,
  pay,
  transition,
  reviewOrder,
  primaryBuyer,
  primaryMaker,
  actorFor,
  type Order,
  type Status,
  type Commerce,
} from "../domain/commerce.ts";
import {
  validBusiness,
  day,
  type Business,
  type Work,
} from "../domain/business.ts";
import { designById, makerById } from "./catalog.ts";
import { businessRules as rules } from "../config/business.ts";

export const customers = [
  "Nara",
  "Lintang",
  "Bima",
  "Ayu",
  "Fajar",
  "Mila",
  "Dimas",
  "Hana",
  "Yuni",
  "Reza",
  "Sita",
  "Laras",
];
// buyer index, studio, design, last recorded stage
const scenarios: [number, string, string, Status][] = [
  [0, "perca", "kawung", "paid"],
  [0, "perca", "boro", "inspection"],
  [0, "perca", "vest", "sewing"],
  [0, "perca", "lurik", "accepted"],
  [0, "perca", "sage", "received"],
  [0, "perca", "ikat", "ready"],
  [0, "perca", "skirt", "revision"],
  [0, "perca", "botani", "completed"],
  [0, "perca", "kawung", "completed"],
  [1, "perca", "boro", "completed"],
  [2, "perca", "vest", "completed"],
  [3, "perca", "kawung", "completed"],
  [4, "perca", "lurik", "completed"],
  [5, "perca", "boro", "completed"],
  [6, "perca", "sage", "completed"],
  [7, "perca", "kawung", "completed"],
  [8, "perca", "vest", "completed"],
  [9, "perca", "boro", "completed"],
  [10, "intan", "ikat", "completed"],
  [11, "budi", "vest", "completed"],
  [0, "sari", "skirt", "completed"],
  [2, "maya", "rajut", "completed"],
  [4, "rani", "botani", "completed"],
  [0, "sari", "kawung", "rejected"],
];
const source = (design: string) =>
  design === "boro"
    ? "jeans"
    : design === "kawung" || design === "vest"
      ? "jaket"
      : "kemeja";
const photo = (source: string, name: string) => ({ source, name });
const work = (
  id: string,
  title: string,
  category: string,
  story: string,
  before: string,
  after: string,
): Work => ({
  id,
  title,
  category,
  story,
  before: photo(before, "Pakaian awal"),
  after: photo(after, title),
});
function studio(now: number): Business {
  const maker = makerById(primaryMaker)!;
  return {
    version: 1,
    profile: {
      name: maker.name,
      bio: maker.bio,
      skill: maker.skill,
      area: maker.area,
      experience: "8 tahun berkarya di Malang",
      equipment: "Mesin jahit denim, obras, dan bordir",
      available: true,
      portrait: photo("perca", "Studio Perca"),
      studio: photo("atelier-perca", "Atelier Klojen"),
    },
    works: [
      work(
        "hutan",
        "Rompi Hutan",
        "Rompi",
        "Jaket lapangan dibentuk ulang dengan sulam daun dan tali depan.",
        "olive-old",
        "olive",
      ),
      work(
        "kawung",
        "Jaket Crop Kawung",
        "Jaket",
        "Perca batik menutup bagian denim yang aus.",
        "jaket",
        "kawung",
      ),
      work(
        "boro",
        "Tote Denim Boro",
        "Tas",
        "Saku jeans asli dipertahankan pada tas dengan jahit jelujur.",
        "jeans",
        "boro",
      ),
      work(
        "senja",
        "Kemeja Senja",
        "Atasan",
        "Kemeja lama dengan potongan baru dan panel tenun.",
        "kemeja",
        "ikat",
      ),
    ],
    charges: [
      {
        id: "promo-awal",
        kind: "promotion",
        amount: rules.promotionPrice,
        at: now - 2 * day,
        until: now + (rules.promotionDays - 2) * day,
      },
      { id: "tarik-awal", kind: "withdraw", amount: 100000, at: now - 6 * day },
      {
        id: "promo-lama",
        kind: "promotion",
        amount: rules.promotionPrice,
        at: now - 13 * day,
        until: now - 6 * day,
      },
    ],
    partnerRead: [],
  };
}
const comments = [
  "Jahitan rapat, bagian dalamnya juga rapi.",
  "Ukuran pas dan komunikasinya jelas.",
  "Motif tersambung mulus. Suka hasilnya!",
  "Prosesnya jelas dari awal sampai pengambilan.",
  "Hasilnya bagus, pengemasan bisa lebih rapi.",
  "Detail kecilnya benar-benar diperhatikan.",
  "Revisi dikerjakan sesuai arahan.",
  "Bahannya nyaman dan tetap terasa seperti baju favoritku.",
  "Penjahit memberi ide yang cocok dengan bahan.",
  "Ukuran sesuai, selesai tepat waktu.",
  "Jahitan kuat dan rapi.",
  "Potongannya bagus, warna tetap terjaga.",
];
function example(base: Commerce, index: number, now: number): Order {
  const [customer, makerId, key, status] = scenarios[index]!;
  const design = designById(key)!;
  const id = "demo" + String(104 + index).padStart(4, "0");
  const buyerId = customer === 0 ? primaryBuyer : "customer-" + customer;
  const finalAt =
    now -
    (index < 7
      ? (index + 1) * 3600000
      : index === 7
        ? 6 * 3600000
        : (index - 6) * 2 * day);
  const steps: Status[] =
    status === "rejected"
      ? ["rejected"]
      : [
          "accepted",
          "received",
          "inspection",
          ...(status === "revision"
            ? ["revision" as const]
            : ["approved" as const]),
          "cutting",
          "sewing",
          "packing",
          "ready",
          ...(index % 2 ? ["shipping" as const] : []),
          "delivered",
          "completed",
        ];
  const events = steps.slice(0, steps.indexOf(status) + 1);
  const at = finalAt - events.length * 6 * 3600000;
  const concept: Concept = {
    mode: "Template",
    id: "concept-" + id,
    created: at - 3600000,
    design: key,
    template: key,
    material: design.material,
    style: design.style,
    photos: [photo(source(key), "Pakaian awal")],
    changes: [],
    note:
      index === 0 ? "Pertahankan kancing asli di bagian depan." : design.detail,
  };
  const pending = beginCheckout(
    {
      ...base,
      orders: [],
      drafts: [],
      name: customer === 0 ? base.name : customers[customer]!,
      measurements: { chest: 92, waist: 74, sleeve: 56 },
    },
    concept.id,
    makerId,
    id,
  );
  const draft = pending.drafts[0]!;
  if (index % 2) draft.handover = "courier";
  let order: Order = {
    ...pay(pending, [concept], draft, at).orders[0]!,
    buyerId,
    managed: makerId === primaryMaker,
  };
  for (const [n, target] of events.entries()) {
    const note =
      target === "revision"
        ? "Sisakan kelim yang lebih lebar."
        : target === "rejected"
          ? "Kapasitas penuh."
          : "";
    order = transition(
      order,
      order.events.length,
      target,
      actorFor(target),
      at + (n + 1) * 6 * 3600000,
      note,
      { fibres: true, seams: true, dimensions: true, decision: "safe" },
    );
  }
  if (
    buyerId === primaryBuyer &&
    makerId === primaryMaker &&
    status === "inspection"
  )
    order.messages = [
      {
        id: order.id + "-chat1",
        at,
        partner: false,
        text: "Tolong pertahankan detail kain aslinya, ya.",
      },
      {
        id: order.id + "-chat2",
        at: finalAt,
        partner: true,
        text: "Baik, silakan periksa rancangan sebelum kami potong.",
      },
    ];
  if (order.status !== status) throw Error("Invalid demo timeline");
  return status === "completed" && index !== 7
    ? reviewOrder(order, {
        at: finalAt + 3600000,
        stars: index % 4 ? 5 : 4,
        comment: comments[(index - 8) % comments.length]!,
      })
    : order;
}
import { initializePlatform } from "./platform-seed.ts";
export function ecosystem(raw: unknown, now: number) {
  const state = initializePlatform(restoreBusiness(raw, now), now);
  return state && seedConversations(state, now);
}
function restoreBusiness(raw: unknown, now: number): Buyer | null {
  const existing = restoreBuyer(raw);
  if (!existing) return null;
  if (existing.commerce.business !== undefined)
    return validBusiness(existing.commerce) ? existing : null;
  const fresh = raw === undefined;
  const state = fresh ? initialBuyer() : existing;
  const c = state.commerce;
  const orders = scenarios.map((_, i) => example(c, i, now));
  // Never clobber earlier user-owned identifiers on upgrade.
  if (
    !fresh &&
    (orders.some(
      (seed) =>
        c.orders.some((o) => o.id === seed.id) ||
        c.drafts.some((d) => d.id === seed.id) ||
        state.history.some((h) => h.id === seed.concept.id),
    ) ||
      c.tickets.some((t) => t.id === "ticket-111"))
  )
    return null;
  const history = orders
    .filter((o) => o.buyerId === primaryBuyer)
    .map((o) => o.concept);
  const ticket = {
    id: "ticket-111",
    orderId: orders[7]!.id,
    kind: "warranty" as const,
    at: now - 3600000,
    message: "Panjang lengan kanan berbeda 3 cm. Mohon disamakan.",
    evidence: photo("botani", "Baju yang perlu diperiksa"),
    updates: [],
  };
  const merged = {
    ...c,
    version: 1 as const,
    business: studio(now),
    orders: [...c.orders, ...orders],
    tickets: [ticket, ...c.tickets],
    plus: fresh || c.plus,
    measurements: fresh ? orders[0]!.measurements : c.measurements,
  };
  return {
    ...state,
    commerce: merged,
    history: [...state.history, ...history],
    credits: fresh ? rules.plusCredits - history.length : state.credits,
    saved: [
      ...new Set([
        ...state.saved,
        "sage",
        "boro",
        history[1]!.id,
        history[3]!.id,
      ]),
    ],
    owned: [...new Set([...state.owned, "sage", "skirt"])],
  };
}
