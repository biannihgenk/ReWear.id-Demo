import { MessagesLink } from "../commerce/messages";
import { markRead } from "@/domain/chat";
import { orderCode } from "@/domain/commerce";
import { useRouter } from "next/navigation";
import { business } from "@/domain/business";
import { notices } from "@/domain/notices";
import { Button } from "@/components/ui/controls";
import { dateLabel, useCommerce } from "../commerce/common";
import { Art, route } from "../buyer/shared";
import { path } from "../partner/shared";
export function Inbox({ partner = false }: { partner?: boolean }) {
  const { c, commit } = useCommerce();
  const entries = notices(c, partner);
  const read = partner ? business(c).partnerRead : c.read;
  const router = useRouter();
  function mark(keys: string[]) {
    return commit((data) => markRead(data, partner, keys));
  }
  return (
    <>
      <MessagesLink partner={partner} />
      <Button
        variant="quiet"
        disabled={entries.every((e) => read.includes(e.key))}
        onClick={() => mark(entries.map((e) => e.key))}
      >
        Tandai semua dibaca
      </Button>
      {entries.map((e) => (
        <button
          key={e.key}
          className="message"
          onClick={async () => {
            await mark([e.key]);
            if (e.chat) {
              router.push((partner ? path : route)("chat", e.orderId));
              return;
            }
            if (e.consult) {
              router.push(
                partner
                  ? path("consult", e.consult)
                  : route("consult", e.consult),
              );
              return;
            }
            const href =
              !e.orderId && !e.transaction && !e.ticket
                ? partner
                  ? path("profile")
                  : route("profile")
                : partner
                  ? e.transaction
                    ? path("transaction", e.transaction)
                    : e.ticket
                      ? path("tickets", e.ticket)
                      : e.review
                        ? path("reviews")
                        : path("order", e.orderId)
                  : route(e.ticket ? "help" : "order", e.orderId);
            router.push(href);
          }}
        >
          <Art
            id={e.image}
            snapshot={c.orders.find((o) => o.id === e.orderId)?.concept}
          />
          <span>
            {!read.includes(e.key) && <small className="unread">Baru · </small>}
            <strong>{e.title}</strong>
            <br />
            {e.orderId && orderCode(e.orderId) + " · "}
            {dateLabel(e.at)}
          </span>
        </button>
      ))}
    </>
  );
}
