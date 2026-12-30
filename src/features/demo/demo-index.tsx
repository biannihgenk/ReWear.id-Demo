import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { roles } from "@/domain/demo";
import { perspectives } from "@/data/seed";
import { RoleIcon } from "./role-icon";
import { SessionStatus } from "./session";
import { VideoShowcase } from "./video-showcase";
import styles from "./demo.module.css";

export function DemoIndex() {
  return (
    <>
      <div className={styles.demo}>
        <div className={styles.intro}>
          <div className={styles.art}>
            <Image
              src="/brand/upcycling-hero.webp"
              width={1536}
              height={1024}
              alt=""
              preload
              sizes="(max-width: 512px) 90vw, 480px"
            />
          </div>
          <h1>
            Baju lama, <span className="text-secondary">gaya baru.</span>
          </h1>
          <p className="mx-auto max-w-sm text-muted">
            Rancang ulang pakaianmu dengan bantuan AI dan wujudkan bersama
            penjahit lokal.
          </p>
        </div>
        <section className="grid gap-4 md:gap-6" aria-labelledby="choose">
          <h2 id="choose" className="text-title md:text-section">
            Coba ReWear.id
          </h2>
          <p className="text-caption text-muted">
            Coba pesanan yang sama dari dua sisi. Semua transaksi adalah
            simulasi lokal.
          </p>
          <nav aria-label="Peran demo" className="grid gap-3">
            {roles.map((role) => (
              <Link key={role} href={`/${role}`} className={styles.row}>
                <RoleIcon role={role} />
                <span className="grid gap-1">
                  <strong className="text-lg leading-tight font-display tracking-tight md:text-title">
                    {perspectives[role].title}
                  </strong>
                  <span className="text-caption text-muted">
                    {perspectives[role].identity} · {perspectives[role].summary}
                  </span>
                </span>
                <ArrowRightIcon
                  size="var(--icon-md)"
                  className="ml-auto text-primary"
                  aria-hidden
                />
              </Link>
            ))}
          </nav>
          <SessionStatus />
        </section>
      </div>
      <VideoShowcase />
    </>
  );
}
