import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { AppFrame } from "@/components/layouts/app-frame";

export const metadata: Metadata = {
  title: { default: "ReWear.id", template: "%s | ReWear.id" },
  description: "Rancang ulang pakaian lama bersama penjahit lokal.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { viewportFit: "cover" };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
