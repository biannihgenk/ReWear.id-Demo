import type { Concept } from "./buyer.ts";
import type { Order, Measurements } from "./commerce.ts";
import { conceptInfo } from "./platform.ts";
export type Adjustment = {
  width: number;
  length: number;
  notes: string;
  at: number;
};
export function validAdjustment(a: Adjustment) {
  return (
    !!a &&
    [a.width, a.length].every(
      (n) => Number.isFinite(n) && n >= 10 && n <= 220,
    ) &&
    Number.isSafeInteger(a.at) &&
    typeof a.notes === "string" &&
    !!a.notes.trim() &&
    a.notes.length <= 500
  );
}
export function correct(o: Order, revision: number, a: Adjustment): Order {
  if (
    o.makerId !== "perca" ||
    !["accepted", "received", "revision"].includes(o.status) ||
    !validAdjustment(a) ||
    revision !== (o.specs?.length ?? 0)
  )
    return o;
  return { ...o, specs: [...(o.specs ?? []), a] };
}
const recipes: Record<string, string[]> = {
  Celana: [
    "Kaki depan dan belakang berpasangan, ban pinggang",
    "Jaga garis tengah dan panjang pesak.",
    "Satukan pesak, sisi dalam dan luar sebelum ban pinggang.",
    "Uji langkah dan kenyamanan duduk.",
    "Sedang",
  ],
  Gaun: [
    "Badan depan dan belakang, rok dan pelapis leher",
    "Selaraskan garis pinggang kedua bagian.",
    "Tutup kupnat, satukan bahu dan sambung rok.",
    "Periksa jatuh rok saat melangkah.",
    "Tinggi",
  ],
  Blazer: [
    "Muka, lapel, punggung, lengan dan furing",
    "Cadangkan bahan lapel dan lapisan.",
    "Bentuk kupnat, stabilkan lapel dan pasang furing.",
    "Uji jatuh bahu dan posisi kancing.",
    "Tinggi",
  ],
  Rajut: [
    "Badan, lengan, rib dan manset",
    "Kunci tepi sebelum menggunting.",
    "Sambung dengan tusuk lentur dan rapikan rib.",
    "Uji elastisitas dan benang lepas.",
    "Tinggi",
  ],
  Topi: [
    "Mahkota, dinding dan dua lapis pinggiran",
    "Pilih bagian padat untuk pinggiran.",
    "Sambung dinding ke mahkota lalu tindas pinggiran.",
    "Uji lingkar kepala dan simetri tepi.",
    "Sedang",
  ],
  Celemek: [
    "Panel muka, tali silang dan saku",
    "Pilih bagian tahan gesek untuk saku.",
    "Kelim tepi dan jahit silang tali.",
    "Uji panjang tali dan jangkauan saku.",
    "Ringan",
  ],
  Cape: [
    "Dua panel depan, punggung dan kerah",
    "Jaga kelepak bahu tetap utuh.",
    "Satukan bahu dan lapisi bukaan lengan.",
    "Uji gerak tangan.",
    "Tinggi",
  ],
  Jumpsuit: [
    "Badan depan dan belakang, kaki, lengan dan sabuk",
    "Sisakan kelonggaran di pesak.",
    "Sambung kaki, lalu badan di pinggang.",
    "Uji duduk dan panjang badan.",
    "Tinggi",
  ],
  Tas: [
    "Dua bidang badan, gusset alas dan sepasang tali",
    "Petakan bidang terbesar ke badan tas, gunakan bagian kuat untuk tali dan alas.",
    "Satukan badan dengan alas memakai kampuh tertutup. Jahit silang pangkal tali.",
    "Uji beban tali, sudut alas dan akses saku.",
    "Sedang",
  ],
  Rok: [
    "Ban pinggang dan panel A depan serta belakang",
    "Cocokkan arah motif sepanjang panel sebelum dipotong.",
    "Sambung sisi, obras kampuh, pasang ban elastis lalu ratakan kelim.",
    "Uji elastis pinggang dan panjang kelim saat bergerak.",
    "Sedang",
  ],
  Rompi: [
    "Dua muka, satu punggung dan lapisan kerung",
    "Tandai garis kerung baru. Cadangkan sisa lengan untuk lapisan.",
    "Bentuk kupnat, satukan bahu dan sisi, tutup kampuh dengan pelapis.",
    "Periksa simetri bukaan dan ruang gerak ketiak.",
    "Tinggi",
  ],
  Jaket: [
    "Sepasang muka, punggung, lengan dan panel bahu",
    "Tandai garis potong dari bahu. Sisakan bahan untuk ban bawah.",
    "Jahit aplikasi sebelum menutup bahu. Gunakan kampuh pipih dan tindas ganda.",
    "Cocokkan tinggi saku, manset dan kedua sisi penutup.",
    "Tinggi",
  ],
  Atasan: [
    "Muka, punggung, dua lengan dan lapisan leher",
    "Petakan arah serat, sisakan lebar untuk garis leher dan kelim.",
    "Satukan bahu, pasang lengan, obras sisi lalu kelim.",
    "Periksa leher, jatuh bahu dan panjang lengan.",
    "Ringan",
  ],
};
const lengths: Record<string, number> = {
  Celana: 94,
  Gaun: 112,
  Cape: 56,
  Topi: 15,
  Celemek: 82,
  Jumpsuit: 142,
};
export function brief(c: Concept, size: Measurements | null, a?: Adjustment) {
  const item = conceptInfo(c),
    k = item.category,
    r = recipes[k] ?? recipes.Atasan!,
    ai = c.prediction?.advice;
  const bag = k === "Tas",
    skirt = k === "Rok" || k === "Celana",
    short =
      c.cut === "Crop" ||
      c.changes.includes("Potong pendek") ||
      /crop|pendek|bolero/i.test([item.title, c.finish, c.note].join(" "));
  const width =
    a?.width ??
    (k === "Topi"
      ? 29
      : bag
        ? 38
        : skirt
          ? (size?.waist ?? 74) / 2
          : (size?.chest ?? 92) / 2 +
            (c.cut === "Longgar" ? 8 : c.cut === "Pas badan" ? 2 : 4));
  const length =
    a?.length ??
    lengths[k] ??
    (bag ? 34 : short ? 48 : skirt ? 68 : k === "Rompi" ? 56 : 62);
  const dimensions: Record<string, number> = {
    "Lebar datar": width,
    Panjang: length,
  };
  if (k === "Topi") dimensions["Lingkar kepala acuan"] = 58;
  else if (bag) Object.assign(dimensions, { Tali: 54, Alas: 9 });
  else if (skirt) dimensions["Lingkar pinggang"] = size?.waist ?? 74;
  else {
    dimensions["Lingkar dada"] = size?.chest ?? 92;
    if (!["Rompi", "Cape", "Celemek", "Gaun"].includes(k))
      dimensions["Panjang lengan"] = size?.sleeve ?? 56;
  }
  return {
    width,
    length,
    dimensions,
    complexity: ai?.complexity ?? item.complexity ?? r[4],
    qc: r[3],
    details: {
      Transformasi: ai?.modifications ?? item.detail,
      "Warna, motif & potongan":
        [c.palette, c.cut, c.finish, ...c.changes]
          .filter(Boolean)
          .join(" · ") || "Pertahankan warna asal, cocokkan aksen pada foto.",
      "Bahan asal & pemetaan": [
        ai?.reuse ?? item.source ?? (c.example ? item.detail : r[1]),
        c.retain && "Pertahankan " + c.retain,
      ]
        .filter(Boolean)
        .join(" · "),
      Tambahan: [c.material, ai?.extra].filter(Boolean).join(" · "),
      "Panel & potong": ai?.panels ?? r[0],
      "Jahitan & konstruksi": ai?.technique ?? r[2],
      "Urutan produksi":
        ai?.steps ??
        "Validasi dan persetujuan → " +
          r[1] +
          " " +
          r[2] +
          " → Uji pas dan setrika.",
      Kelayakan:
        ai?.check ??
        "Cek serat, arah regang dan luas kain setelah jahitan dibuka. Uji kampuh pada sisa bahan.",
      "Arahan Buyer": c.note,
      "Koreksi mitra": a?.notes,
    },
  };
}
