"use client";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { DemoBackdrop } from "@/features/demo/demo-backdrop";
import styles from "./frame.module.css";

export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (["/buyer", "/partner", "/admin"].includes(pathname))
    return <>{children}</>;
  const isDemo = pathname === "/demo";
  const frame = (
    <div className={styles.frame}>
      <header className="flex items-center justify-between gap-3">
        <BrandLink />
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
  if (!isDemo) return frame;
  return (
    <div className={styles.demoShell}>
      <DemoBackdrop />
      {frame}
    </div>
  );
}

export function BrandLink() {
  return (
    <Link
      href="/demo"
      className="flex min-h-11 items-center"
      aria-label="ReWear.id, kembali ke pilihan peran"
    >
      <span className={styles.logo}>
        <Image
          src="/brand/identity.png"
          alt="ReWear.id"
          width={1774}
          height={887}
          sizes="360px"
          preload
        />
      </span>
    </Link>
  );
}
