import { catalog, samples } from "./catalog.ts";
import type { Buyer, Concept, Draft } from "../domain/buyer.ts";
import { findTemplate } from "../domain/platform.ts";
export const guide: Record<
  string,
  { ref: string; look: string; finish: string; note: string; reason: string }
> = {
  jaket: {
    ref: "kawung",
    look: "Denim biru pudar",
    finish: "Crop · indigo dan soga · kawung",
    note: "Jaga kerah dan manset asli, sisipkan batik di bahu.",
    reason:
      "Garis bahu memberi batas alami untuk panel motif tanpa membongkar kerah.",
  },
  kemeja: {
    ref: "lurik",
    look: "Putih · oversized",
    finish: "Lilit · gading · simpul",
    note: "Buat blus lilit, manfaatkan lengan longgar untuk pita.",
    reason: "Lebar badan memberi ruang untuk tumpang tindih blus.",
  },
  jeans: {
    ref: "boro",
    look: "Indigo · saku belakang",
    finish: "Kotak · biru nila · jelujur",
    note: "Buat tas bahu dengan saku asli di luar dan alas ganda.",
    reason: "Dua kaki celana membentuk bidang depan dan belakang tas.",
  },
  "batik-shirt": {
    ref: "vest",
    look: "Batik soga · kerah terbuka",
    finish: "Lurus · cokelat · parang",
    note: "Jadikan rompi ringan, selaraskan motif di sisi dan pertahankan kancing.",
    reason: "Bukaan depan dapat digunakan kembali tanpa ritsleting baru.",
  },
  tee: {
    ref: "botani",
    look: "Hijau sage · leher bulat",
    finish: "Boxy · hijau sage · sulam daun",
    note: "Tetap gunakan rib leher, tambahkan sulam kecil di dada.",
    reason: "Sulam kecil menjaga kelenturan badan kaos.",
  },
  "old-botani": {
    ref: "botani",
    look: "Sweater pasir · bekas aus",
    finish: "Santai · krem dan lumut · botani",
    note: "Tutup area aus di dada dengan aplikasi daun bersulam.",
    reason: "Aplikasi menutup bagian aus tanpa memendekkan badan sweater.",
  },
  "old-lurik": {
    ref: "lurik",
    look: "Garis tipis · lengan penuh",
    finish: "Lilit · biru dan putih · garis",
    note: "Ubah lengan menjadi pengikat blus. Pertemukan garis di tengah.",
    reason: "Arah garis mempertegas simpul depan dan memberi acuan simetri.",
  },
  "old-vest": {
    ref: "vest",
    look: "Blazer arang · lapel lebar",
    finish: "Pas badan · arang · kupnat",
    note: "Bongkar lengan dan pakai pelapis untuk merapikan lubang lengan.",
    reason: "Lapel dan kancing sudah membentuk bukaan rompi yang rapi.",
  },
};
export const readySamples = [
  "jaket",
  "jeans",
  "old-lurik",
  "old-vest",
  "old-botani",
];
export function sampleDraft(id: string): Draft {
  const g = guide[id]!,
    item = catalog.find((t) => t.id === g.ref)!;
  return {
    mode: "Template",
    template: item.id,
    style: item.style,
    material: item.material,
    changes: [],
    photos: [{ source: id, name: samples.find((s) => s.id === id)!.label }],
    finish: g.finish,
    note: g.note,
  };
}
export function openExample(s: Buyer, id: string, created: number): Buyer {
  const draft = sampleDraft(id),
    key = "contoh-" + id;
  const spec = findTemplate(s.commerce, draft.template!);
  if (!spec?.published || spec.price || s.history.some((c) => c.id === key))
    return s;
  const concept: Concept = {
    ...draft,
    id: key,
    created,
    design: spec.id,
    spec,
    example: id,
  };
  return { ...s, history: [concept, ...s.history] };
}
