import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/controls";
import { makers, type Maker } from "@/data/catalog";
import { businessRules } from "@/config/business";
import { makerOrders, practiceOrders } from "@/domain/partner";
import { CheckCircle, SealCheck } from "../buyer/icons";
import { useCommerce } from "../commerce/common";
import { Scene, path } from "./shared";

export function Login({ join, selected }: { join: boolean; selected: Maker }) {
  const { c, commit } = useCommerce();
  const router = useRouter();
  const [id, setId] = useState(selected.id);
  const [busy, setBusy] = useState(false);
  async function login() {
    setBusy(true);
    await commit((data) => ({
      ...data,
      portal: { makerId: id, active: false },
    }));
    router.replace(path("verify") + (join ? "&join=1" : ""));
  }
  return (
    <div className="p-login">
      <div className="p-duo">
        <Scene
          name={join ? "atelier" : "tailor"}
          alt="Penjahit di atelier demo"
        />
        <div>
          <Scene name="tools" />
          <Scene name="stitch" />
        </div>
      </div>
      <div>
        <small className="p-eyebrow">Portal mitra</small>
        <h1>{join ? "Bergabung sebagai mitra" : "Fashion Maker"}</h1>
        <p>
          {join
            ? "Pelajari proses kurasi dengan profil usaha fiktif. Tidak perlu mengirim dokumen pribadi."
            : "Kelola pesanan, periksa pola, dan pantau upah jahit di satu tempat."}
        </p>
      </div>
      <div className="p-benefit">
        <SealCheck weight="fill" size={23} />
        <span>
          Tech-Pack digital · {100 - businessRules.sewingCommissionPercent}%
          jasa jahit untukmu
        </span>
      </div>
      <label className="field">
        Pilih profil demo
        <select value={id} onChange={(e) => setId(e.target.value)}>
          {makers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} · {m.area} ({makerOrders(c, m.id).length})
            </option>
          ))}
        </select>
      </label>
      <small className="micro">
        {makers.find((m) => m.id === id)?.name} · Profil demo
      </small>
      <Button disabled={busy} onClick={login}>
        {busy
          ? "Menyiapkan…"
          : join
            ? "Mulai kurasi demo"
            : "Masuk portal mitra"}
      </Button>
      <Link className="text-action" href={path(join ? "login" : "join")}>
        {join ? "Sudah terdaftar? Masuk" : "Daftar jadi mitra"}
      </Link>
      <Link className="text-action" href="/demo">
        Kembali ke pilihan peran
      </Link>
    </div>
  );
}

const checks = [
  "Portofolio sebelum dan sesudah",
  "Mesin jahit dan alat obras",
  "Kerapian jahitan dan ukuran",
  "Persetujuan standar kemitraan",
];
export function Verify({ maker, join }: { maker: Maker; join: boolean }) {
  const { c, update } = useCommerce();
  const router = useRouter();
  const [reviewed, setReviewed] = useState(!join);
  const [samples, setSamples] = useState(false);
  const [busy, setBusy] = useState(false);
  const empty = !makerOrders(c, maker.id).length;
  async function activate() {
    setBusy(true);
    await update((s) => {
      if (s.commerce.portal?.makerId !== maker.id) return s;
      const next =
        samples && empty ? practiceOrders(s, maker.id, Date.now()) : s;
      return {
        ...next,
        commerce: {
          ...next.commerce,
          portal: { makerId: maker.id, active: true },
        },
      };
    });
    router.replace(path("home"));
  }
  return (
    <>
      <div className="p-cover">
        <Scene name="atelier" />
        <div>
          <small>
            {maker.name} · {maker.area}
          </small>
          <h2>{reviewed ? "Lolos kurasi" : "Tinjau standar kerja"}</h2>
        </div>
      </div>
      <p className="hint">
        Simulasi verifikasi mitra. Periksa bahan sebelum memotong dan tunggu
        persetujuan pola dari pelanggan.
      </p>
      <ul className="p-checks">
        {checks.map((item, i) => (
          <li key={item}>
            <CheckCircle
              size={22}
              weight={i < 3 || reviewed ? "fill" : "regular"}
            />
            {item}
          </li>
        ))}
      </ul>
      <Guide short />
      {join && (
        <label className="checkline">
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(e) => setReviewed(e.target.checked)}
          />
          Saya memahami standar kerja demo
        </label>
      )}
      {empty && (
        <label className="checkline">
          <input
            type="checkbox"
            checked={samples}
            onChange={(e) => setSamples(e.target.checked)}
          />
          Tambahkan dua pesanan latihan ke Buyer dan Mitra
        </label>
      )}
      <div className="purchase">
        <Button onClick={activate} disabled={!reviewed || busy}>
          Masuk ke dasbor mitra
        </Button>
      </div>
    </>
  );
}
export function Guide({ short = false }: { short?: boolean }) {
  return (
    <div className="p-guide">
      {!short && <Scene name="tools" />}
      <details open={!short}>
        <summary>Panduan kerja & standar mutu</summary>
        <ol>
          <li>
            Cocokkan desain dan catatan dengan kemampuan atelier sebelum
            menerima.
          </li>
          <li>
            Gunakan ukuran pelanggan dalam cm. Konfirmasi angka contoh sebelum
            memotong. Toleransi demo ±{businessRules.measurementToleranceCm} cm.
          </li>
          <li>
            Periksa kain fisik dan ajukan pola atau penguatan. Tunggu
            persetujuan terbaru sebelum memotong.
          </li>
          <li>
            Periksa jahitan, kemas dengan kertas kraft, lalu catat penyerahan.
            Upah tercatat saat Buyer mengonfirmasi penerimaan.
          </li>
        </ol>
      </details>
    </div>
  );
}
