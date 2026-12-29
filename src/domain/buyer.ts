import {
  currentPlan,
  paused,
  findTemplate,
  visible,
  type Template,
} from "./platform.ts";
import { newCommerce, validCommerce, type Commerce } from "./commerce.ts";
import { businessRules } from "../config/business.ts";
import { perspectives } from "../data/seed.ts";
import {
  catalog,
  designById,
  samples,
  styles,
  materials,
  changes,
  type Design,
} from "../data/catalog.ts";
export const demoCredits = businessRules.freeCredits;
export const photoLimit = 4;
export type Photo = { name: string; source: string | Blob };
export type Draft = {
  mode: "Manual" | "Template";
  photos: Photo[];
  template: string | null;
  style: string;
  material: string;
  changes: string[];
  finish?: string;
  note: string;
};
export type Prediction = { analysis: string; render?: Photo };
export type Concept = Draft & {
  prediction?: Prediction;
  id: string;
  design: string;
  spec?: Template;
  created: number;
};
export type Buyer = {
  commerce: Commerce;
  version: 1;
  draft: Draft;
  history: Concept[];
  saved: string[];
  owned: string[];
  credits: number;
};
export function initialBuyer(): Buyer {
  return {
    version: 1,
    commerce: newCommerce(perspectives.buyer.identity),
    draft: {
      mode: "Template",
      photos: [],
      template: null,
      style: "Kasual",
      material: "Batik",
      changes: [],
      note: "",
    },
    history: [],
    saved: [],
    owned: [],
    credits: demoCredits,
  };
}
export function toggle(values: string[], key: string) {
  return values.includes(key)
    ? values.filter((value) => value !== key)
    : [...values, key];
}
export function hasAccess(state: Buyer, item: Design) {
  const live = findTemplate(state.commerce, item.id);
  return (
    !!live && ((live.published && !live.price) || state.owned.includes(item.id))
  );
}
export function selectTemplate(state: Buyer, item: Design): Buyer {
  if (!hasAccess(state, item)) return state;
  return {
    ...state,
    draft: {
      ...state.draft,
      mode: "Template",
      template: item.id,
      style: item.style,
      material: item.material,
    },
  };
}
export function manualMatch(draft: Draft, items: Design[] = [...catalog]) {
  const description = [draft.note, ...draft.changes].join(" ").toLowerCase();
  const score = (item: Design) => {
    const terms = [item.category, ...item.title.split(" ")];
    return (
      (terms.some((term) => description.includes(term.toLowerCase())) ? 8 : 0) +
      (item.material === draft.material ? 4 : 0) +
      (item.style === draft.style ? 3 : 0) +
      (description.includes("potong pendek") && item.id === "kawung" ? 3 : 0)
    );
  };
  return (
    items
      .filter((item) => !item.price)
      .sort((a, b) => score(b) - score(a))[0] ?? catalog[0]
  );
}
export function generate(
  state: Buyer,
  id: string,
  created: number,
  prediction?: Prediction,
): Buyer {
  const { draft, credits, history } = state;
  const item =
    draft.mode === "Manual"
      ? manualMatch(draft, visible(state))
      : findTemplate(state.commerce, draft.template ?? "");
  const unlimited = currentPlan(state.commerce) === "ultra";
  if (
    !item ||
    !hasAccess(state, item) ||
    !draft.photos.length ||
    paused(state.commerce) ||
    (!unlimited && credits < 1) ||
    history.some((entry) => entry.id === id)
  )
    return state;
  const concept = {
    ...draft,
    prediction,
    id,
    created,
    design: item.id,
    spec: findTemplate(state.commerce, item.id),
  };
  return {
    ...state,
    history: [concept, ...history],
    credits: unlimited ? credits : credits - 1,
  };
}
function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}
function validDraft(value: unknown, c: Commerce): value is Draft {
  const draft = value as Draft | undefined;
  return (
    !!draft &&
    (draft.mode === "Template" || draft.mode === "Manual") &&
    Array.isArray(draft.photos) &&
    draft.photos.length <= photoLimit &&
    draft.photos.every(
      (p) =>
        p &&
        typeof p.name === "string" &&
        (p.source instanceof Blob || samples.some((s) => s.id === p.source)),
    ) &&
    (draft.template === null || !!findTemplate(c, draft.template)) &&
    styles.includes(draft.style) &&
    materials.includes(draft.material) &&
    strings(draft.changes) &&
    draft.changes.every((key) => changes.includes(key)) &&
    (draft.finish === undefined || typeof draft.finish === "string") &&
    typeof draft.note === "string"
  );
}
export function validBuyer(value: unknown): value is Buyer {
  const data = value as Buyer | undefined;
  return (
    data?.version === 1 &&
    validCommerce(data.commerce) &&
    strings(data.saved) &&
    strings(data.owned) &&
    validDraft(data.draft, data.commerce) &&
    Number.isSafeInteger(data.credits) &&
    data.credits >= 0 &&
    Array.isArray(data.history) &&
    data.history.every(
      (c) =>
        typeof c?.id === "string" &&
        !!findTemplate(data.commerce, c.design) &&
        Number.isFinite(c.created) &&
        (!c.prediction ||
          (typeof c.prediction.analysis === "string" &&
            (!c.prediction.render ||
              c.prediction.render.source instanceof Blob))) &&
        validDraft(c, data.commerce) &&
        c.photos.length > 0,
    )
  );
}

export function recommend(history: Concept[], items: Design[] = [...catalog]) {
  const latest = history[0];
  if (!latest) return items.slice(0, 5);
  const source = designById(latest.design);
  const affinity = (item: Design) => {
    return (
      Number(item.style === latest.style) * 2 +
      Number(item.material === latest.material) * 2 +
      Number(item.category === source?.category)
    );
  };
  return items
    .filter((item) => item.id !== latest.design)
    .sort((a, b) => affinity(b) - affinity(a))
    .slice(0, 5);
}

// Phase 03A has the same design schema and no commerce field.
export function restoreBuyer(value: unknown): Buyer | null {
  if (value === undefined) return initialBuyer();
  const candidate =
    value && typeof value === "object" && !("commerce" in value)
      ? { ...value, commerce: newCommerce(perspectives.buyer.identity) }
      : value;
  return validBuyer(candidate) ? candidate : null;
}
