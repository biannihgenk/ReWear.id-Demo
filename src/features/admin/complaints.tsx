import Link from "next/link";
import { ticketLabels, ticketStatus } from "@/domain/business";
import { Empty, Panel, path, useAdmin } from "./shared";

export function Complaints() {
  const { id, c } = useAdmin();
  const tickets = c.tickets.filter((t) =>
    !t.orderId
      ? id === "demo-buyer"
      : c.orders.some(
          (o) => o.id === t.orderId && (o.makerId === id || o.buyerId === id),
        ),
  );
  return (
    <Panel title="Tiket terkait">
      {tickets.map((t) => (
        <Link className="adm-entry" href={path("quality", t.id)} key={t.id}>
          {ticketLabels[ticketStatus(t)]} · {t.message}
        </Link>
      ))}
      {!tickets.length && <Empty />}
    </Panel>
  );
}
