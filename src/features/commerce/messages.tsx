import Link from "next/link";
import { useState } from "react";
import { ChatCircleTextIcon } from "@phosphor-icons/react/dist/csr/ChatCircleText";
import { conversations } from "@/domain/chat";
import { makerName, primaryMaker } from "@/domain/commerce";
import { conceptInfo } from "@/domain/platform";
import { Art, route } from "../buyer/shared";
import { CaretRight, MagnifyingGlass } from "../buyer/icons";
import { path } from "../partner/shared";
import { dateLabel, orderNumber, useCommerce } from "./common";
import styles from "./chat.module.css";
export function MessagesLink({ partner = false }: { partner?: boolean }) {
  const { c } = useCommerce();
  const count = conversations(c, partner).reduce((n, t) => n + t.count, 0);
  return (
    <Link
      className={styles.entry}
      href={partner ? path("messages") : route("messages")}
    >
      <ChatCircleTextIcon size={23} />
      Percakapan {count > 0 && <b>{count} baru</b>}
      <CaretRight />
    </Link>
  );
}
export function Messages({ partner = false }: { partner?: boolean }) {
  const { c } = useCommerce();
  const [query, set] = useState(""),
    [onlyUnread, toggle] = useState(false);
  const name = partner ? c.name : makerName(c, primaryMaker);
  const list = conversations(c, partner).filter(
    (t) =>
      (!onlyUnread || t.count) &&
      [
        name,
        t.order ? orderNumber(t.order) : "Konsultasi",
        conceptInfo(t.concept).title,
        ...t.messages.map((m) => m.text),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="search">
        <MagnifyingGlass size={20} />
        <input
          aria-label="Cari percakapan"
          type="search"
          placeholder="Cari pesan atau desain"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <div className="chips">
        {["Semua", "Belum dibaca"].map((label, i) => (
          <button
            key={label}
            aria-pressed={onlyUnread === !!i}
            onClick={() => toggle(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      {!list.length && <p className="hint">Tidak ada percakapan yang cocok.</p>}
      {list.map(({ concept, order, count, last }) => (
        <Link
          key={order?.id ?? concept.id}
          className={styles.row}
          href={(partner ? path : route)(
            order ? "chat" : "consult",
            order?.id ?? concept.id,
          )}
        >
          <Art snapshot={concept} id={concept.design} />
          <div>
            <small>
              {order ? orderNumber(order) : "Konsultasi"} · {dateLabel(last.at)}
            </small>
            <h3>{conceptInfo(concept).title}</h3>
            <span>
              {last.partner === partner ? "Kamu" : name} ·{" "}
              {last.photo && "Foto · "}
              {last.text}
            </span>
          </div>
          {count ? (
            <b aria-label={count + " belum dibaca"}>{count}</b>
          ) : (
            <CaretRight />
          )}
        </Link>
      ))}
    </>
  );
}
