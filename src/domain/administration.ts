import {
  platform,
  curationLabels,
  validTemplate,
  customers,
  type Curation,
  type Template,
  type Log,
} from "./platform.ts";
import { primaryMaker, primaryBuyer, type Commerce } from "./commerce.ts";
import { business, ticketStatus } from "./business.ts";
import type { Buyer } from "./buyer.ts";
import { makers } from "../data/catalog.ts";
import { perspectives } from "../data/seed.ts";

export type Command =
  | { entity: "buyers"; action: "credits"; delta: number }
  | { entity: "buyers"; action: "account" }
  | { entity: "makers"; action: "curate"; status: Curation; reviewed: boolean }
  | { entity: "templates"; action: "save"; template: Template }
  | { entity: "orders"; action: "flag" | "note" }
  | { entity: "quality"; action: "note" | "request" | "resolve" | "close" }
  | { entity: "promotions"; action: "placement" };
export function promotions(c: Commerce) {
  const p = platform(c);
  return [
    ...business(c).charges.flatMap((t) =>
      t.kind === "promotion" && t.until
        ? [
            {
              id: t.id,
              maker: primaryMaker,
              amount: t.amount,
              at: t.at,
              until: t.until,
            },
          ]
        : [],
    ),
    p.secondaryPromo,
  ].sort((a, b) => b.at - a.at);
}
export function administer(
  s: Buyer,
  cmd: Command,
  ref: string,
  reason: string,
  id: string,
  at: number,
  expected: number,
): Buyer {
  const c = s.commerce,
    p = platform(c);
  if (
    !reason.trim() ||
    reason.length > 400 ||
    !id ||
    !Number.isFinite(at) ||
    expected !== p.audit.length ||
    p.audit.some((l) => l.id === id)
  )
    return s;
  const log: Log = {
    actor: perspectives.admin.identity,
    action: "",
    entity: cmd.entity,
    ref,
    id,
    at,
    reason: reason.trim(),
  };
  const next = { ...p },
    commerce = { ...c, platform: next },
    result = { ...s, commerce };
  switch (cmd.entity) {
    case "buyers": {
      const buyer = customers(s).find((b) => b.id === ref);
      if (!buyer) return s;
      const updated = { ...buyer };
      if (cmd.action === "credits") {
        const value = buyer.credits + cmd.delta;
        if (
          buyer.plan === "ultra" ||
          !cmd.delta ||
          !Number.isSafeInteger(value) ||
          value < 0 ||
          value > 10000
        )
          return s;
        updated.credits = value;
        if (ref === primaryBuyer) result.credits = value;
        log.action = "Kredit AI · " + buyer.credits + " → " + value;
      } else {
        updated.paused = !buyer.paused;
        log.action = updated.paused ? "Akun dijeda" : "Akun diaktifkan";
      }
      next.buyers = p.buyers.map((b) => (b.id === ref ? updated : b));
      break;
    }
    case "makers": {
      const previous = p.curation[ref];
      if (
        !makers.some((m) => m.id === ref) ||
        !previous ||
        cmd.status === previous ||
        cmd.status === "pending" ||
        !Object.hasOwn(curationLabels, cmd.status) ||
        (!cmd.reviewed && cmd.status === "verified")
      )
        return s;
      next.curation = { ...p.curation, [ref]: cmd.status };
      log.action =
        curationLabels[previous] + " → " + curationLabels[cmd.status];
      break;
    }
    case "templates": {
      const item = cmd.template,
        old = p.templates.find((t) => t.id === ref);
      if (
        !validTemplate(item) ||
        ref !== item.id ||
        item.revision !== (old?.revision ?? -1) ||
        (!old && !/^custom-[a-f0-9-]{36}$/.test(ref))
      )
        return s;
      const saved = { ...item, revision: item.revision + 1 };
      next.templates = old
        ? p.templates.map((t) => (t.id === ref ? saved : t))
        : [saved, ...p.templates];
      log.action =
        (old ? old.title + " · " + old.price + " → " : "") +
        item.title +
        " · " +
        item.price +
        " · " +
        (item.published ? "Terbit" : "Draf");
      break;
    }
    case "orders": {
      if (!c.orders.some((o) => o.id === ref)) return s;
      if (cmd.action === "flag") {
        const flagged = p.flags.includes(ref);
        next.flags = flagged
          ? p.flags.filter((x) => x !== ref)
          : [...p.flags, ref];
        log.action = flagged ? "Tanda ditutup" : "Perlu perhatian";
      } else log.action = "Catatan internal";
      break;
    }
    case "promotions": {
      if (!promotions(c).some((t) => t.maker === ref && t.until > at)) return s;
      const hidden = p.hidden.includes(ref);
      next.hidden = hidden
        ? p.hidden.filter((x) => x !== ref)
        : [...p.hidden, ref];
      log.action = hidden ? "Promosi dilanjutkan" : "Promosi dijeda";
      break;
    }
    case "quality": {
      const t = c.tickets.find((t) => t.id === ref);
      if (!t || ticketStatus(t) === "closed") return s;
      const resolved = ticketStatus(t) === "resolved";
      if (cmd.action === "note") log.action = "Catatan internal";
      else if (cmd.action === "request" && !resolved)
        log.action = "Informasi diminta";
      else if (
        (cmd.action === "resolve" && !resolved) ||
        (cmd.action === "close" && resolved)
      ) {
        const status = resolved ? "closed" : "resolved";
        log.action = resolved ? "Tiket ditutup" : "Solusi diajukan";
        commerce.tickets = c.tickets.map((x) =>
          x === t
            ? {
                ...x,
                updates: [
                  ...(x.updates ?? []),
                  { status, at, message: "Admin · " + reason.trim() },
                ],
              }
            : x,
        );
      } else return s;
      break;
    }
  }
  next.audit = [log, ...p.audit];
  return result;
}
