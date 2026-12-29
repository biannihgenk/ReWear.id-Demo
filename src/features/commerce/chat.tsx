import { useRef, useState } from "react";
import { newId } from "@/domain/id";
import { connected, markRead, send } from "@/domain/chat";
import { business } from "@/domain/business";
import { makerName, type Order } from "@/domain/commerce";
import { dateLabel, useCommerce } from "./common";
import styles from "./chat.module.css";

export function Chat({
  order,
  partner = false,
  admin = false,
}: {
  order: Order;
  partner?: boolean;
  admin?: boolean;
}) {
  const { c, commit, notify } = useCommerce();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  if (!connected(order)) return null;
  const messages = order.messages ?? [];
  const read = partner ? business(c).partnerRead : c.read;
  const unread = messages
    .filter((m) => m.partner !== partner && !read.includes(m.id))
    .map((m) => m.id);
  function seen() {
    if (unread.length && !admin)
      void commit((c) => markRead(c, partner, unread));
  }
  async function submit() {
    if (!text.trim() || lock.current) return;
    lock.current = true;
    setBusy(true);
    const message = { id: newId(), text: text.trim(), at: Date.now(), partner };
    try {
      const next = await commit((c) =>
        send(markRead(c, partner, unread), order.id, message),
      );
      if (
        next.orders
          .find((o) => o.id === order.id)
          ?.messages?.some((m) => m.id === message.id)
      )
        setText("");
      else notify("Pesan belum terkirim.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <details
      className={styles.thread}
      onToggle={(e) => {
        if (e.currentTarget.open) seen();
      }}
    >
      <summary>
        Chat pesanan · {messages.length}
        {!admin && unread.length > 0 && (
          <strong> · {unread.length} baru</strong>
        )}
      </summary>
      <div role="log" aria-label="Percakapan">
        {!messages.length && (
          <p>Belum ada pesan. Diskusikan detail jahitan di sini.</p>
        )}
        {messages.map((m) => (
          <article key={m.id} data-own={!admin && partner === m.partner}>
            <small>
              {m.partner ? makerName(c, order.makerId) : c.name} ·{" "}
              {dateLabel(m.at)}
            </small>
            {m.text}
          </article>
        ))}
      </div>
      {!admin && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <input
            aria-label="Pesan chat"
            onFocus={seen}
            value={text}
            disabled={busy}
            maxLength={500}
            placeholder="Tulis pesan…"
            onChange={(e) => setText(e.target.value)}
          />
          <button disabled={busy || !text.trim()}>Kirim pesan</button>
        </form>
      )}
    </details>
  );
}
