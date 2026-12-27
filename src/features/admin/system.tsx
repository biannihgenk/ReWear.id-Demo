import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { businessRules as rules, plans } from "@/config/business";
import { rupiah } from "@/data/catalog";
import { activity } from "@/domain/analytics";
import { platform } from "@/domain/platform";
import { SessionStatus } from "../demo/session";
import { Panel, Empty, Facts, stamp, path, useAdmin } from "./shared";
export function Inbox() {
  const { p, c, update } = useAdmin(),
    [only, set] = useState(false),
    router = useRouter();
  const all = activity(c),
    unread = all.filter((e) => !p.read.includes(e.key));
  const rows = only ? unread : all;
  async function mark(keys: string[]) {
    await update((s) => {
      const current = platform(s.commerce);
      return {
        ...s,
        commerce: {
          ...s.commerce,
          platform: {
            ...current,
            read: [...new Set([...current.read, ...keys])],
          },
        },
      };
    });
  }
  return (
    <Panel
      title={unread.length + " belum dibaca"}
      tools={
        <button
          className="outline"
          disabled={!unread.length}
          onClick={() => mark(unread.map((e) => e.key))}
        >
          Tandai semua dibaca
        </button>
      }
    >
      <label className="adm-check">
        <input
          type="checkbox"
          checked={only}
          onChange={(e) => set(e.target.checked)}
        />
        Hanya yang belum dibaca
      </label>
      {rows.map((e) => (
        <button
          className="adm-entry"
          key={e.key}
          onClick={async () => {
            await mark([e.key]);
            router.push(path(e.entity, e.ref));
          }}
        >
          <span>
            {!p.read.includes(e.key) && <i />}
            {e.title}
          </span>
          <small>{stamp(e.at)}</small>
        </button>
      ))}
      {!rows.length && <Empty text="Semua notifikasi sudah dibaca." />}
    </Panel>
  );
}
export function Settings() {
  const { p } = useAdmin();
  return (
    <>
      <div className="adm-grid">
        <Panel title="Aturan platform">
          <Facts
            items={{
              Komisi: rules.sewingCommissionPercent + "% jasa selesai",
              Garansi: rules.warrantyHours + " jam",
              Toleransi: "±" + rules.measurementToleranceCm + " cm",
              Promosi:
                rupiah(rules.promotionPrice) +
                " / " +
                rules.promotionDays +
                " hari",
              Poin: rules.completionPoints + " per pesanan selesai",
              Kurir: rupiah(rules.courierFee),
            }}
          />
          {Object.values(plans).map((t) => (
            <article key={t.name}>
              {t.name} · {rupiah(t.price)} ·{" "}
              {t.credits ? t.credits + " kredit" : "Tanpa batas"}
            </article>
          ))}
          <small>
            Konfigurasi simulasi hanya bisa dibaca. Perubahan katalog tidak
            menghitung ulang transaksi lama.
          </small>
        </Panel>
        <Panel title="Admin Demo">
          <p>
            Administrator · Data fiktif dalam satu browser dan origin. Identitas
            demo tidak memakai autentikasi produksi.
          </p>
          <div className="adm-actions">
            <Link href="/buyer" className="outline">
              Buka Buyer
            </Link>
            <Link href="/partner" className="outline">
              Buka Fashion Maker
            </Link>
          </div>
          <h3>Pulihkan data demo</h3>
          <p>
            Reset mengembalikan data awal ketiga peran, termasuk transaksi,
            unggahan dan audit.
          </p>
          <SessionStatus />
        </Panel>
      </div>
      <Panel title="Jejak audit">
        {p.audit.map((l) => (
          <Link
            key={l.id}
            className="adm-entry"
            href={path(l.entity === "promotions" ? "makers" : l.entity, l.ref)}
          >
            <b>{l.action}</b>
            <p>{l.reason}</p>
            <small>
              {l.actor} · {stamp(l.at)} · {l.entity} / {l.ref}
            </small>
          </Link>
        ))}
        {!p.audit.length && (
          <Empty text="Tindakan Admin akan tercatat di sini." />
        )}
      </Panel>
    </>
  );
}
