import { Suspense } from "react";
import { RememberRole } from "@/features/demo/session";
import { PartnerApp } from "@/features/partner/app";
import "../buyer/buyer.css";
import "./partner.css";
export const metadata = { title: "Fashion Maker · ReWear.id" };
export default function Page() {
  return (
    <div className="buyer portal">
      <RememberRole role="partner" />
      <Suspense fallback={<p role="status">Membuka portal…</p>}>
        <PartnerApp />
      </Suspense>
    </div>
  );
}
