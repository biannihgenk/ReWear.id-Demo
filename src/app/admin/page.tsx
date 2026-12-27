import { Suspense } from "react";
import { RememberRole } from "@/features/demo/session";
import { CommandCenter } from "@/features/admin/app";
import "./admin.css";
import "./charts.css";
import "./responsive.css";
export const metadata = { title: "Administrator · ReWear.id" };
export default function Page() {
  return (
    <div className="admin">
      <RememberRole role="admin" />
      <Suspense fallback={<p role="status">Membuka ruang kerja…</p>}>
        <CommandCenter />
      </Suspense>
    </div>
  );
}
