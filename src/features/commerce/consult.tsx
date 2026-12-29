import Link from "next/link";
import { useState } from "react";
import { newId } from "@/domain/id";
import { conceptInfo } from "@/domain/platform";
import { available, primaryMaker, makerName } from "@/domain/commerce";
import { markRead } from "@/domain/chat";
import { route, Art } from "../buyer/shared";
import { Sheet } from "../partner/tech";
import { path } from "../partner/shared";
import { useCommerce, dateLabel, GarmentPair } from "./common";
import styles from "./chat.module.css";
export function Consultations() {
  const { c } = useCommerce();
  return (
    <>
      {c.consults?.map((t) => (
        <Link
          key={t.concept.id}
          href={path("consult", t.concept.id)}
          className="resume"
        >
          <Art id={t.concept.design} snapshot={t.concept} />
          <span>
            Konsultasi · {c.name}
            <strong>{conceptInfo(t.concept).title}</strong>
            {t.messages.at(-1)?.text.slice(0, 54)}
          </span>
        </Link>
      ))}
    </>
  );
}
export function Consult({
  id,
  partner = false,
}: {
  id: string;
  partner?: boolean;
}) {
  const { state, c, commit, notify } = useCommerce();
  const [text, set] = useState(""),
    [busy, lock] = useState(false);
  const thread = c.consults?.find((t) => t.concept.id === id);
  const design =
    thread?.concept ?? (!partner && state.history.find((v) => v.id === id));
  const order = c.orders.find(
    (o) =>
      o.conceptId === id &&
      o.makerId === primaryMaker &&
      o.buyerId === "demo-buyer",
  );
  if (!design)
    return order ? (
      <Link
        className="action"
        href={partner ? path("order", order.id) : route("order", order.id)}
      >
        Buka chat pesanan
      </Link>
    ) : (
      <p>Konsultasi belum tersedia.</p>
    );
  const unread =
    thread?.messages.filter((m) => m.partner !== partner).map((m) => m.id) ??
    [];
  const maker = makerName(c, primaryMaker);
  return (
    <>
      <h2>{conceptInfo(design).title}</h2>
      <GarmentPair concept={design} />
      <details className="rw-fold">
        <summary>Brief & Tech-Pack</summary>
        <Sheet c={design} size={c.measurements} />
      </details>
      <section className={styles.thread}>
        <h3>{partner ? c.name : maker} · Konsultasi</h3>
        <div role="log">
          {thread?.messages.map((m) => (
            <article key={m.id} data-own={m.partner === partner}>
              <small>
                {m.partner ? maker : c.name} · {dateLabel(m.at)}
              </small>
              {m.text}
            </article>
          ))}
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim() || busy) return;
            lock(true);
            const message = {
              id: newId(),
              text: text.trim(),
              partner,
              at: Date.now(),
            };
            try {
              const next = await commit((data) => {
                if (
                  !available(data, primaryMaker) ||
                  data.platform?.created !== c.platform?.created
                )
                  return data;
                const existing = data.consults?.find(
                  (t) => t.concept.id === id,
                );
                if (!existing && (partner || !!thread)) return data;
                const messages = [...(existing?.messages ?? []), message];
                return {
                  ...markRead(data, partner, unread),
                  consults: [
                    { concept: design, messages },
                    ...(data.consults?.filter((t) => t.concept.id !== id) ??
                      []),
                  ],
                };
              });
              if (next.consults?.[0]?.messages.at(-1)?.id === message.id)
                set("");
              else notify("Periksa ketersediaan mitra dan status konsultasi.");
            } finally {
              lock(false);
            }
          }}
        >
          <input
            placeholder="Tulis pertanyaan…"
            aria-label="Pesan konsultasi"
            maxLength={500}
            disabled={busy}
            value={text}
            onFocus={() => {
              if (unread.length)
                void commit((data) => markRead(data, partner, unread));
            }}
            onChange={(e) => set(e.target.value)}
          />
          <button disabled={busy || !text.trim()}>Kirim pesan</button>
        </form>
      </section>
      <p className="hint">
        Desain terlampir otomatis. Percakapan akan dilanjutkan di chat setelah
        pembayaran ke {maker}.
      </p>
      {!partner && (
        <Link
          className="action"
          href={route("maker", primaryMaker) + "&concept=" + id}
        >
          Lanjutkan pemesanan
        </Link>
      )}
      {thread && (
        <Link
          className="text-action"
          href={partner ? route("consult", id) : path("consult", id)}
        >
          Lihat sisi {partner ? "Buyer" : maker}
        </Link>
      )}
    </>
  );
}
