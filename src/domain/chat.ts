import {
  primaryBuyer,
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
    !validMessages([message]) ||
    message.at < o.payment.at ||
    o.messages?.some((m) => m.id === message.id)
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
