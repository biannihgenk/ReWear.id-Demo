import type { DemoSession, DemoRole } from "../domain/demo.ts";
export const initialSession: Readonly<DemoSession> = {
  version: 1,
  activeRole: null,
};
export const perspectives = {
  buyer: {
    title: "Buyer",
    identity: "Nara",
    summary: "Pemilik pakaian",
    description:
      "Di sini kamu akan bisa merancang ulang pakaian dan memilih penjahit lokal.",
  },
  partner: {
    title: "Fashion Maker",
    identity: "Studio Perca",
    summary: "Penjahit dan mitra lokal",
    description:
      "Di sini kamu akan bisa menilai desain, menerima pesanan, dan memperbarui progres jahitan.",
  },
  admin: {
    title: "Administrator",
    identity: "Admin Demo",
    summary: "Pengelola platform",
    description:
      "Di sini kamu akan bisa memantau pesanan, mitra, dan komisi platform.",
  },
} as const satisfies Record<
  DemoRole,
  { title: string; identity: string; summary: string; description: string }
>;
