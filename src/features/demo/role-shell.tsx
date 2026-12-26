import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { buttonStyle } from "@/components/ui/controls";
import { perspectives } from "@/data/seed";
import { roles, type DemoRole } from "@/domain/demo";
import { RoleIcon } from "./role-icon";
import { RememberRole } from "./session";

export function RoleShell({ role }: { role: DemoRole }) {
  const { title, identity, description } = perspectives[role];
  return (
    <section className="mx-auto grid max-w-md justify-items-center gap-5 text-center">
      <RoleIcon role={role} />
      <h1>{title}</h1>
      <p className="font-label text-primary">{identity} · Profil demo</p>
      <p className="text-muted">{description}</p>
      <p className="text-caption font-label text-secondary">
        Pratinjau awal · Fitur belum tersedia
      </p>
      <RememberRole role={role} />
      <nav
        aria-label="Ganti peran demo"
        className="grid w-full gap-2 rounded-panel bg-surface p-4 shadow-panel"
      >
        <h2 className="text-title">Ganti peran</h2>
        {roles
          .filter((option) => option !== role)
          .map((option) => (
            <Link
              key={option}
              className={buttonStyle("secondary")}
              href={`/${option}`}
            >
              {perspectives[option].title}
            </Link>
          ))}
      </nav>
      <Link className={buttonStyle()} href="/demo">
        <ArrowLeftIcon size="var(--icon-sm)" aria-hidden />
        Kembali ke pilihan peran
      </Link>
    </section>
  );
}
