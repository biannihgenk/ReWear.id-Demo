import type { Concept } from "./buyer.ts";
import {
  primaryBuyer,
  available,
  primaryMaker,
  amend,
  validMessages,
  type Message,
  type Commerce,
  type Order,
} from "./commerce.ts";
import { business, changeBusiness } from "./business.ts";
export function connected(o: Order) {
  return o.makerId === primaryMaker && o.buyerId === primaryBuyer;
}
export function send(c: Commerce, id: string, message: Message) {
  const o = c.orders.find((o) => o.id === id);
  if (
    !o ||
    !connected(o) ||
    !validMessages([...(o.messages ?? []), message]) ||
    (message.progress !== undefined &&
      (!canDocument(o) ||
        o.status !== message.progress ||
        message.at < o.events.at(-1)!.at)) ||
    message.at < o.payment.at
  )
    return c;
  return amend(c, id, (current) => ({
    ...current,
    messages: [...(current.messages ?? []), message],
  }));
}
export function markRead(c: Commerce, partner: boolean, keys: string[]) {
  const current = partner ? business(c).partnerRead : c.read;
  const list = [...new Set([...current, ...keys])];
  if (list.length === current.length) return c;
  return partner
    ? changeBusiness(c, { partnerRead: list })
    : { ...c, read: list };
}

export const canDocument = (o: Order) =>
  connected(o) &&
  [
    "received",
    "revision",
    "approved",
    "cutting",
    "sewing",
    "packing",
    "ready",
    "shipping",
  ].includes(o.status);

export function unread(c: Commerce, partner: boolean, messages: Message[]) {
  const read = partner ? business(c).partnerRead : c.read;
  return messages
    .filter((m) => m.partner !== partner && !read.includes(m.id))
    .map((m) => m.id);
}
export function conversations(c: Commerce, partner: boolean) {
  const threads: { concept: Concept; order?: Order; messages: Message[] }[] = [
    ...(c.consults ?? []),
    ...c.orders.filter(connected).map((order) => ({
      order,
      concept: order.concept,
      messages: order.messages ?? [],
    })),
  ];
  return threads
    .filter((t) => t.messages.length)
    .map((t) => ({
      ...t,
      last: t.messages.at(-1)!,
      count: unread(c, partner, t.messages).length,
    }))
    .sort((a, b) => b.last.at - a.last.at);
}
export function consult(
  c: Commerce,
  concept: Concept,
  message: Message,
  continuing: boolean,
) {
  const current = c.consults?.find((t) => t.concept.id === concept.id);
  if (
    !available(c, primaryMaker) ||
    (!current && (continuing || message.partner)) ||
    message.progress ||
    message.at < concept.created
  )
    return c;
  const messages = [...(current?.messages ?? []), message];
  if (!validMessages(messages)) return c;
  return {
    ...c,
    consults: [
      { concept: current?.concept ?? concept, messages },
      ...(c.consults ?? []).filter((t) => t !== current),
    ],
  };
}
