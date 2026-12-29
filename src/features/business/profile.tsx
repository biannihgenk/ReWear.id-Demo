import { newId } from "@/domain/id";
import { curationLabels, platform } from "@/domain/platform";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  business,
  changeBusiness,
  saveWork,
  type Work,
} from "@/domain/business";
import { rating, primaryMaker } from "@/domain/commerce";
import { rupiah } from "@/data/catalog";
import { Button } from "@/components/ui/controls";
import { Heading, PhotoView, route } from "../buyer/shared";
import { Confirm, useCommerce } from "../commerce/common";
import { SealCheck, Star } from "../buyer/icons";
import { Jump, path } from "../partner/shared";
import { Gallery, Picker, useStudio } from "./shared";

export function Profile() {
  const { c, commit } = useCommerce();
  const { profile: p } = business(c);
  const maker = useStudio();
  const stats = rating(maker, c);
  return (
    <>
      <div className="atelier">
        <PhotoView photo={p.studio} />
        <PhotoView photo={p.portrait} />
      </div>
      <div className="profile-info">
        <span className="meta">
          <SealCheck weight="fill" />
          {curationLabels[platform(c).curation[maker.id]!]} · Demo
        </span>
        <h2>{p.name}</h2>
        <p>
          {p.area}, Malang · {p.experience}
        </p>
        <span className="meta">
          <Star weight="fill" />
          {stats.value} · {stats.count} ulasan · Mulai {rupiah(maker.fee)}
        </span>
        <p>{p.bio}</p>
        <p className="micro">
          {p.skill} · {p.equipment}
        </p>
      </div>
      <label className="b-toggle">
        <span>
          Terima pesanan baru
          <small>
            {platform(c).curation[maker.id] !== "verified"
              ? "Menunggu verifikasi"
              : p.available
                ? "Tersedia di marketplace"
                : "Dijeda · Pesanan aktif tetap berjalan"}
          </small>
        </span>
        <input
          role="switch"
          type="checkbox"
          checked={p.available}
          onChange={(e) => {
            const available = e.target.checked;
            void commit((data) =>
              changeBusiness(data, {
                profile: { ...business(data).profile, available },
              }),
            );
          }}
        />
      </label>
      <div className="quick-links">
        <Link href={path("settings")}>Edit profil</Link>
        <Link href={route("maker", primaryMaker)}>Lihat di Buyer</Link>
      </div>
      <Heading to={path("work")} label="Tambah karya">
        Portofolio
      </Heading>
      <Gallery edit />
      <Jump to={path("messages")} label="Percakapan" />
      <Jump to={path("reviews")} label="Ulasan pelanggan" />
      <Jump to={path("growth")} label="Promosi & performa" />
      <Jump to={path("tickets")} label="Garansi & keluhan" />
      <Jump to={path("guide")} label="Bantuan & panduan kerja" />
      <div className="list">
        <Link href="/buyer">Buka Buyer</Link>
        <Link href="/admin">Buka Administrator</Link>
        <Link href="/demo">Kembali ke pilihan peran</Link>
      </div>
    </>
  );
}
const fields = [
  ["name", "Nama usaha"],
  ["area", "Lokasi di Malang"],
  ["skill", "Spesialisasi"],
  ["bio", "Tentang usaha"],
  ["experience", "Pengalaman"],
  ["equipment", "Perlengkapan"],
] as const;
export function Settings() {
  const { c, commit, notify } = useCommerce();
  const router = useRouter();
  const [draft, set] = useState(business(c).profile);
  const valid = fields.every(([key]) => draft[key].trim());
  return (
    <>
      <p className="hint">
        Gunakan identitas dan foto fiktif. Perubahan tampil di marketplace
        lokal.
      </p>
      <div className="b-pair">
        <Picker
          label="Foto profil"
          photo={draft.portrait}
          onChange={(portrait) => set((d) => ({ ...d, portrait }))}
        />
        <Picker
          label="Foto atelier"
          photo={draft.studio}
          onChange={(studio) => set((d) => ({ ...d, studio }))}
        />
      </div>
      {fields.map(([key, label]) => (
        <label className="field" key={key}>
          {label}
          <input
            value={draft[key]}
            required
            maxLength={key === "name" || key === "area" ? 30 : 150}
            onChange={(e) => set({ ...draft, [key]: e.target.value })}
          />
        </label>
      ))}
      <div className="purchase">
        <Button
          disabled={!valid}
          onClick={async () => {
            await commit((data) =>
              changeBusiness(data, {
                profile: {
                  ...draft,
                  available: business(data).profile.available,
                },
              }),
            );
            notify("Profil diperbarui");
            router.replace(path("profile"));
          }}
        >
          Simpan profil
        </Button>
      </div>
    </>
  );
}
export function WorkEditor({ id }: { id: string }) {
  const { c, commit, notify } = useCommerce();
  const router = useRouter();
  const existing = business(c).works.find((w) => w.id === id);
  const [draft, set] = useState<Partial<Work>>(
    existing ?? { category: "Atasan" },
  );
  const [key] = useState(() => id || newId());
  if (id && !existing)
    return (
      <Link className="text-action" href={path("profile")}>
        Karya tidak ditemukan · Kembali
      </Link>
    );
  const valid =
    draft.before && draft.after && draft.title?.trim() && draft.story?.trim();
  return (
    <>
      <p className="hint">
        Dua foto persegi · JPG, PNG, WebP hingga 8 MB. Pratinjau tampil seperti
        di profil publik.
      </p>
      <div className="b-pair">
        <Picker
          label="Sebelum"
          photo={draft.before}
          onChange={(before) => set((d) => ({ ...d, before }))}
        />
        <Picker
          label="Sesudah"
          photo={draft.after}
          onChange={(after) => set((d) => ({ ...d, after }))}
        />
      </div>
      <label className="field">
        Judul karya
        <input
          value={draft.title ?? ""}
          maxLength={55}
          onChange={(e) => set({ ...draft, title: e.target.value })}
        />
      </label>
      <label className="field">
        Kategori
        <select
          value={draft.category}
          onChange={(e) => set({ ...draft, category: e.target.value })}
        >
          {["Atasan", "Jaket", "Rompi", "Rok", "Tas", "Lainnya"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Cerita transformasi
        <textarea
          rows={3}
          value={draft.story ?? ""}
          maxLength={400}
          onChange={(e) => set({ ...draft, story: e.target.value })}
        />
      </label>
      <div className="stack">
        {id && (
          <Confirm
            label="Hapus karya"
            title="Hapus dari portofolio?"
            confirm="Ya, hapus"
            onConfirm={async () => {
              await commit((data) =>
                changeBusiness(data, {
                  works: business(data).works.filter((w) => w.id !== id),
                }),
              );
              router.replace(path("profile"));
            }}
          >
            <p>Karya ini juga akan hilang dari profil publik.</p>
          </Confirm>
        )}
      </div>
      <div className="purchase">
        <Button
          disabled={!valid}
          onClick={async () => {
            if (!valid) return;
            await commit((data) =>
              saveWork(data, { ...draft, id: key } as Work, !!id),
            );
            notify("Karya diterbitkan");
            router.replace(path("profile"));
          }}
        >
          Terbitkan karya
        </Button>
      </div>
    </>
  );
}
