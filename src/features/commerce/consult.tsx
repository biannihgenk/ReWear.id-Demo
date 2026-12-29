import Link from "next/link";
import { conceptInfo } from "@/domain/platform";
import { labels, primaryMaker, makerName } from "@/domain/commerce";
import { connected } from "@/domain/chat";
import { Art, route } from "../buyer/shared";
import { Pattern, Sheet } from "../partner/tech";
import { path } from "../partner/shared";
import { dateLabel, orderNumber, useCommerce } from "./common";
import { Attachment, Conversation } from "./chat";
import styles from "./chat.module.css";

export function Consult({
  id,
  partner = false,
  chat = false,
}: {
  id: string;
  partner?: boolean;
  chat?: boolean;
}) {
  const { state, c } = useCommerce();
  const thread = chat
    ? undefined
    : c.consults?.find((t) => t.concept.id === id);
  const order = c.orders.find(
    (o) => connected(o) && (chat ? o.id === id : o.conceptId === id),
  );
  const design = chat
    ? order?.concept
    : (thread?.concept ?? (!partner && state.history.find((v) => v.id === id)));
  const to = partner ? path : route;
  if (!design)
    return order ? (
      <Link className="action" href={to("chat", order.id)}>
        Buka chat pesanan
      </Link>
    ) : (
      <p>Percakapan belum tersedia.</p>
    );
  const job = chat ? order : undefined;
  const maker = makerName(c, primaryMaker);
  const event = job?.events.at(-1);
  const other = partner ? "Buyer" : maker;
  return (
    <>
      <div className={styles.room}>
        <div className={styles.context}>
          <Art id={design.design} snapshot={design} />
          <div>
            <small>
              {job ? orderNumber(job) : "Konsep"} · Desain v
              {design.edition ?? 1} · Spek v{1 + (job?.specs?.length ?? 0)}
            </small>
            <h3>{conceptInfo(design).title}</h3>
            <small>
              {design.style} · {design.material}
            </small>
          </div>
        </div>
        {job && event && (
          <Link className={styles.update} href={to("order", job.id)}>
            <strong>
              {labels[job.status]} · {dateLabel(event.at)}
            </strong>
            {event.note && job.status !== "paid" && <span>{event.note}</span>}
            {job.specs?.at(-1) && <span>{job.specs.at(-1)?.notes}</span>}
            <b>
              {job.status === "inspection" && !partner
                ? "Tinjau Pre-Cutting Check"
                : "Detail pesanan"}{" "}
              →
            </b>
          </Link>
        )}
        <details className="rw-fold">
          <summary>Brief & Tech-Pack</summary>
          <small className="micro">ID desain · {design.id}</small>
          <div className={styles.originals}>
            {design.photos.map((photo, i) => (
              <Attachment key={i} photo={photo} />
            ))}
          </div>
          {job ? (
            <Pattern order={job} />
          ) : (
            <Sheet c={design} size={c.measurements} />
          )}
          {partner && job && !["paid", "rejected"].includes(job.status) && (
            <Link className="text-action" href={path("tech", job.id)}>
              Buka Tech-Pack mitra
            </Link>
          )}
        </details>
        <section className={styles.thread}>
          <h3>
            {partner ? c.name : maker} · {job ? "Pesanan" : "Konsultasi"}
          </h3>
          <Conversation
            key={id}
            order={job}
            concept={design}
            messages={job?.messages ?? thread?.messages ?? []}
            partner={partner}
          />
        </section>
      </div>
      {!job && (
        <p className="hint">
          Konsultasi berlanjut di chat pesanan setelah pembayaran ke {maker}.
        </p>
      )}
      {!job && !partner && (
        <Link
          className="action"
          href={
            route("maker", primaryMaker) + "&concept=" + encodeURIComponent(id)
          }
        >
          Lanjutkan pemesanan
        </Link>
      )}
      {(thread || job) && (
        <Link
          className="text-action"
          href={(partner ? route : path)(job ? "chat" : "consult", id)}
        >
          Lihat sisi {other}
        </Link>
      )}
    </>
  );
}
