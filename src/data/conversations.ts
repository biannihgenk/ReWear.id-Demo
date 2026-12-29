import type { Buyer, Concept } from "../domain/buyer.ts";
import type { Order, Message } from "../domain/commerce.ts";
import { connected } from "../domain/chat.ts";
import { sampleDraft } from "./studio.ts";

function seedOrder(o: Order): Order {
  if (!connected(o) || o.messages?.length) return o;
  const at = o.events.at(-1)!.at;
  const pair = (
    question: string,
    answer: string,
    photo?: Message["photo"],
  ): Order => ({
    ...o,
    messages: [
      { id: o.id + "-ask", partner: false, at, text: question },
      {
        id: o.id + "-answer",
        partner: true,
        at: at + 600000,
        text: answer,
        ...(photo ? { photo, progress: o.status } : {}),
      },
    ],
  });
  if (o.id === "demo0104" && o.status === "paid")
    return pair(
      "Bisa pakai kancing asli jaket saya?",
      "Bisa, kami cek dulu kondisi kancing dan lebar panelnya sebelum menerima pesanan.",
    );
  if (o.id === "demo0106" && o.status === "sewing")
    return pair(
      "Bagaimana sambungan bagian sisi rompi?",
      "Sisinya sudah disatukan. Kami perkuat lagi dengan jahitan kedua.",
      { name: "Detail jahitan sisi", source: "stitch" },
    );
  if (o.id === "demo0112" && o.status === "completed")
    return pair(
      "Jaketnya sudah saya terima. Bagaimana cara merawat batiknya?",
      "Cuci terpisah dengan air dingin dan jemur di tempat teduh agar warna motifnya awet.",
    );
  return o;
}
export function seedConversations(state: Buyer, now: number): Buyer {
  const c = state.commerce;
  if (c.communicationVersion) return state;
  const concept: Concept = {
    ...sampleDraft("old-lurik"),
    example: "old-lurik",
    design: "lurik",
    id: "consult-lurik",
    created: now - 3000000,
  };
  const add =
    !state.history.some((h) => h.id === concept.id) &&
    !c.consults?.some((t) => t.concept.id === concept.id);
  const messages: Message[] = [
    {
      id: "lurik-question",
      at: now - 2400000,
      partner: false,
      text: "Kalau kemejanya dibuat lebih pendek, bisakah motif lurik tetap menyambung di saku?",
    },
    {
      id: "lurik-response",
      at: now - 1800000,
      partner: true,
      text: "Bisa. Kami sejajarkan garis saku dengan panel depan. Mau kelimnya lurus atau melengkung?",
    },
  ];
  return {
    ...state,
    history: add ? [...state.history, concept] : state.history,
    commerce: {
      ...c,
      communicationVersion: 1,
      orders: c.orders.map(seedOrder),
      consults: [
        ...(c.consults ?? []),
        ...(add ? [{ concept, messages }] : []),
      ],
    },
  };
}
