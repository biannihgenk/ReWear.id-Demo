"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { Button } from "@/components/ui/controls";
import { resetBuyer } from "@/data/buyer-repository";
import { demoRepository } from "@/data/demo-session";
import { perspectives } from "@/data/seed";
import { isRole, type DemoRole } from "@/domain/demo";

const sessionChange = "rewear-session-change";
function subscribe(refresh: () => void) {
  window.addEventListener(sessionChange, refresh);
  window.addEventListener("storage", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    window.removeEventListener(sessionChange, refresh);
    window.removeEventListener("storage", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}
export function RememberRole({ role }: { role: DemoRole }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!demoRepository.save(role)) queueMicrotask(() => setFailed(true));
  }, [role]);
  return failed ? (
    <p role="status" className="text-warning">
      Browser tidak bisa menyimpan pilihan ini. Kamu tetap bisa membuka semua
      peran.
    </p>
  ) : null;
}
export function SessionStatus() {
  const snapshot = useSyncExternalStore(
    subscribe,
    demoRepository.read,
    () => null,
  );
  const [resetStatus, setResetStatus] = useState<"done" | "failed" | null>(
    null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLParagraphElement>(null);
  async function reset() {
    dialog.current?.close();
    let saved = false;
    try {
      if (snapshot === "unavailable" || demoRepository.save(null)) {
        await resetBuyer();
        saved = true;
      }
    } catch {
      if (isRole(snapshot)) demoRepository.save(snapshot);
      saved = false;
    }
    setResetStatus(saved ? "done" : "failed");
    window.dispatchEvent(new Event(sessionChange));
    heading.current?.focus();
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 text-caption text-muted">
      <p role="status" tabIndex={-1} ref={heading}>
        {resetStatus === "failed"
          ? "Pilihan belum terhapus. Coba lagi."
          : snapshot === "unavailable"
            ? "Browser memblokir penyimpanan pilihan."
            : snapshot === "invalid"
              ? "Data demo tidak terbaca. Pilih peran lagi."
              : isRole(snapshot)
                ? `Terakhir dibuka · ${perspectives[snapshot].title}`
                : resetStatus === "done"
                  ? "Data demo telah dipulihkan."
                  : "Semua profil menggunakan data fiktif."}
      </p>
      {(snapshot !== null || resetStatus === "failed") && (
        <Button variant="quiet" onClick={() => dialog.current?.showModal()}>
          <ArrowCounterClockwiseIcon size="var(--icon-sm)" aria-hidden />
          Reset
        </Button>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="reset-title"
        aria-describedby="reset-info"
      >
        <h2 id="reset-title">Pulihkan data awal?</h2>
        <p className="my-4 text-body" id="reset-info">
          Perubahan profil, foto, pesanan dan transaksi lokal akan dihapus.
          Seluruh data latihan Buyer dan Studio Perca kembali ke kondisi awal.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Batal
          </Button>
          <Button onClick={reset}>Reset demo</Button>
        </div>
      </dialog>
    </div>
  );
}
