import { useEffect, useRef, useState } from "react";
import { ArrowBendUpLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowBendUpLeft";
import { PaperPlaneTiltIcon } from "@phosphor-icons/react/dist/csr/PaperPlaneTilt";
import { newId } from "@/domain/id";
import type { Concept, Photo } from "@/domain/buyer";
import {
  canDocument,
  connected,
  consult,
  markRead,
  send,
  unread,
} from "@/domain/chat";
import {
  labels,
  makerName,
  primaryMaker,
  type Order,
  type Message,
} from "@/domain/commerce";
import { Camera, X } from "../buyer/icons";
import { PhotoView } from "../buyer/shared";
import { decode } from "../buyer/upload";
import { dateLabel, useCommerce } from "./common";
import styles from "./chat.module.css";

export function Attachment({ photo }: { photo: Photo }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className={styles.photo}
        aria-label={"Perbesar " + photo.name}
        onClick={() => dialog.current?.showModal()}
      >
        <PhotoView photo={photo} />
      </button>
      <dialog ref={dialog} className={styles.zoom} aria-label={photo.name}>
        <PhotoView photo={photo} />
        <button type="button" onClick={() => dialog.current?.close()}>
          Tutup foto
        </button>
      </dialog>
    </>
  );
}
type Context = {
  order?: Order;
  concept: Concept;
  messages: Message[];
  partner: boolean;
  admin?: boolean;
};
export function Conversation(props: Context) {
  const { order, partner, admin, messages, concept } = props;
  const { c, commit } = useCommerce();
  const [reply, setReply] = useState<Message>();
  const log = useRef<HTMLDivElement>(null);
  const byId = new Map(messages.map((m) => [m.id, m]));
  const keys = admin ? "" : unread(c, partner, messages).join("|");
  const sent = useRef("");
  useEffect(() => {
    function read() {
      if (!keys) {
        sent.current = "";
        return;
      }
      if (document.hidden || sent.current === keys) return;
      sent.current = keys;
      void commit((data) => markRead(data, partner, keys.split("|")));
    }
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [commit, keys, partner]);
  useEffect(() => {
    const node = log.current;
    if (!node) return;
    const latest = () => {
      node.scrollTop = node.scrollHeight;
    };
    latest();
    const observer = new ResizeObserver(latest);
    observer.observe(node);
    return () => observer.disconnect();
  }, [messages.length]);
  return (
    <>
      <div role="log" aria-label="Percakapan" className={styles.log} ref={log}>
        {!messages.length && (
          <p>
            Bagikan ide atau tanyakan detail jahitan. Desainmu sudah terlampir.
          </p>
        )}
        {messages.map((m) => {
          const quoted = m.reply && byId.get(m.reply);
          return (
            <article key={m.id} data-own={!admin && partner === m.partner}>
              <small>
                {m.partner ? makerName(c, primaryMaker) : c.name} ·{" "}
                {dateLabel(m.at)}
              </small>
              {order && m.at < order.payment.at && (
                <small>Konsultasi sebelum pesanan</small>
              )}
              {quoted && <aside>{quoted.text}</aside>}
              {m.progress && <strong>Progres · {labels[m.progress]}</strong>}
              {m.photo && <Attachment photo={m.photo} />}
              <div>{m.text}</div>
              {!admin && (
                <button
                  className={styles.reply}
                  aria-label={"Balas " + m.text.slice(0, 40)}
                  onClick={() => setReply(m)}
                >
                  <ArrowBendUpLeftIcon size={18} />
                </button>
              )}
            </article>
          );
        })}
      </div>
      {!admin && (
        <Composer
          {...props}
          key={order?.id ?? concept.id}
          reply={reply}
          clear={() => setReply(undefined)}
        />
      )}
    </>
  );
}
function Composer({
  order,
  concept,
  messages,
  partner,
  reply,
  clear,
}: Context & { reply: Message | undefined; clear: () => void }) {
  const { c, update, notify } = useCommerce();
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<Photo>();
  const [stage, setStage] = useState<Order["status"]>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false),
    file = useRef<HTMLInputElement>(null),
    input = useRef<HTMLInputElement>(null);
  const progress = stage === order?.status ? stage : undefined;
  useEffect(() => {
    const field = input.current;
    const viewport = window.visualViewport;
    if (!field || !viewport) return;
    function reveal() {
      if (!field || !viewport || document.activeElement !== field) return;
      const box = field.getBoundingClientRect();
      const bottom = Math.min(
        viewport.offsetTop + viewport.height,
        document.querySelector(".dock")?.getBoundingClientRect().top ??
          innerHeight,
      );
      if (box.bottom + 20 > bottom)
        window.scrollBy(0, box.bottom - bottom + 32);
      else if (box.top < viewport.offsetTop + 80)
        window.scrollBy(0, box.top - viewport.offsetTop - 96);
    }
    if (reply || photo || progress) {
      field.focus({ preventScroll: true });
      reveal();
    }
    field.addEventListener("focus", reveal);
    viewport.addEventListener("resize", reveal);
    return () => {
      field.removeEventListener("focus", reveal);
      viewport.removeEventListener("resize", reveal);
    };
  }, [photo, reply, progress]);
  async function attach(f: File) {
    setBusy(true);
    try {
      setPhoto({
        ...(await decode(f)),
        name: "Foto " + (order ? "pesanan" : "konsultasi"),
      });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Foto tidak terbaca.");
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (lock.current || busy || (!text.trim() && !photo)) return;
    lock.current = true;
    setBusy(true);
    const message: Message = {
      id: newId(),
      partner,
      text: text.trim() || "Lampiran foto",
      at: Date.now(),
      photo,
      reply: reply?.id,
      progress,
    };
    try {
      const { commerce: next } = await update((s) => {
        if (s.commerce.platform?.created !== c.platform?.created) return s;
        const active = s.history.find((h) => h.id === concept.id);
        const commerce = order
          ? send(s.commerce, order.id, message)
          : active
            ? consult(s.commerce, active, message, !!messages.length)
            : s.commerce;
        return { ...s, commerce };
      });
      const list = order
        ? next.orders.find((o) => o.id === order.id)?.messages
        : next.consults?.find((t) => t.concept.id === concept.id)?.messages;
      if (list?.some((m) => m.id === message.id)) {
        setText("");
        setPhoto(undefined);
        clear();
        setStage(undefined);
      } else notify("Pesan belum terkirim. Periksa status pesanan atau mitra.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form
      className={styles.composer}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {partner && order && canDocument(order) && (
        <button
          type="button"
          className={styles.progress}
          aria-pressed={!!progress}
          onClick={() => {
            setStage(progress ? undefined : order.status);
            input.current?.focus();
          }}
        >
          {progress ? "Masuk linimasa" : "Bagikan progres"} ·{" "}
          {labels[order.status]}
        </button>
      )}
      {reply && (
        <aside>
          Balas · {reply.text.slice(0, 72)}
          <button type="button" aria-label="Batal membalas" onClick={clear}>
            <X />
          </button>
        </aside>
      )}
      {photo && (
        <aside>
          <PhotoView photo={photo} />
          Foto terlampir
          <button
            type="button"
            aria-label="Hapus lampiran"
            onClick={() => setPhoto(undefined)}
          >
            <X />
          </button>
        </aside>
      )}
      <div>
        <input
          type="file"
          hidden
          ref={file}
          accept="image/jpeg,image/png,image/webp"
          aria-label="Foto percakapan"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void attach(f);
          }}
        />
        <button
          type="button"
          disabled={busy}
          aria-label="Lampirkan foto"
          onClick={() => file.current?.click()}
        >
          <Camera size={23} />
        </button>
        <input
          aria-label={order ? "Pesan chat" : "Pesan konsultasi"}
          ref={input}
          maxLength={500}
          value={text}
          placeholder={progress ? "Catatan progres…" : "Tulis pesan…"}
          onChange={(e) => setText(e.target.value)}
          readOnly={busy}
        />
        <button
          aria-label="Kirim pesan"
          disabled={busy || (!text.trim() && !photo)}
        >
          <PaperPlaneTiltIcon weight="fill" size={22} />
        </button>
      </div>
    </form>
  );
}
export function Chat({
  order,
  partner = false,
  admin = false,
}: {
  order: Order;
  partner?: boolean;
  admin?: boolean;
}) {
  const { c } = useCommerce();
  const [open, setOpen] = useState(false);
  if (!connected(order)) return null;
  const messages = order.messages ?? [];
  const count = unread(c, partner, messages).length;
  return (
    <details
      className={styles.thread}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        Chat pesanan · {messages.length}
        {!admin && count > 0 && <strong> · {count} baru</strong>}
        {partner && canDocument(order) && (
          <small className={styles.prompt}>
            Kirim foto dan catatan progres
          </small>
        )}
      </summary>
      {open && (
        <Conversation
          concept={order.concept}
          order={order}
          partner={partner}
          admin={admin}
          messages={messages}
        />
      )}
    </details>
  );
}
