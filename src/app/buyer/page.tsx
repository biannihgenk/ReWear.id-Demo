import { Suspense } from "react";
import { BuyerApp } from "@/features/buyer/app";
import { RememberRole } from "@/features/demo/session";
import "./buyer.css";
export const metadata = { title: "Buyer" };
export default function Page() {
  return (
    <div className="buyer">
      <RememberRole role="buyer" />
      <Suspense fallback={<p role="status">Membuka beranda…</p>}>
        <BuyerApp />
      </Suspense>
    </div>
  );
}
