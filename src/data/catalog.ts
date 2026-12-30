import { additions } from "./collection.ts";
import { ateliers } from "./ateliers.ts";
export const catalog = [
  {
    id: "kawung",
    title: "Jaket Crop Kawung",
    category: "Jaket",
    style: "Streetwear",
    material: "Batik",
    price: 0,
    detail:
      "Potong jaket denim hingga pinggang. Pasang perca kawung di bahu dan saku, lalu pertahankan jahitan asli pada kerah.",
  },
  {
    id: "ikat",
    title: "Kemeja Senja",
    category: "Atasan",
    style: "Kasual",
    material: "Tenun",
    price: 15000,
    detail:
      "Sisipkan panel tenun warna bata pada satu sisi kemeja polos. Kerah terbuka dan lengan pendek memberi ruang gerak.",
  },
  {
    id: "sage",
    title: "Rompi Kanopi",
    category: "Rompi",
    style: "Romantis",
    material: "Katun",
    price: 20000,
    detail:
      "Lapisi perca katun dengan teknik quilting. Tambahkan sulaman bunga dan dua tali pengikat di bagian depan.",
  },
  {
    id: "boro",
    title: "Tote Denim Boro",
    category: "Tas",
    style: "Streetwear",
    material: "Denim",
    price: 0,
    detail:
      "Gabungkan potongan celana jeans menjadi tas bahu. Pertahankan saku belakang dan kuatkan sambungan dengan tusuk jelujur.",
  },
  {
    id: "lurik",
    title: "Blus Simpul",
    category: "Atasan",
    style: "Minimalis",
    material: "Katun",
    price: 0,
    detail:
      "Ubah kemeja bergaris menjadi blus lilit. Gunakan sisa lengan panjang untuk membuat pita di pinggang.",
  },
  {
    id: "vest",
    title: "Rompi Arang",
    category: "Rompi",
    style: "Minimalis",
    material: "Katun",
    price: 0,
    detail:
      "Lepas lengan blazer lalu bentuk garis pinggang dengan kupnat. Pertahankan lapel lebar dan kancing asli.",
  },
  {
    id: "skirt",
    title: "Rok Perca Laras",
    category: "Rok",
    style: "Romantis",
    material: "Batik",
    price: 25000,
    detail:
      "Susun kain batik sisa dalam panel memanjang dengan lipit lembut dan pinggang elastis.",
  },
  {
    id: "rajut",
    title: "Bolero Mentari",
    category: "Atasan",
    style: "Romantis",
    material: "Katun",
    price: 18000,
    detail:
      "Sambung potongan rajut katun bermotif bunga menjadi bolero pendek dengan tepi bergelombang.",
  },
  {
    id: "botani",
    title: "Sweater Botani",
    category: "Atasan",
    style: "Kasual",
    material: "Katun",
    price: 0,
    detail:
      "Tutup bagian sweater yang bernoda dengan perca bersulam daun. Jahit tepi panel menggunakan benang kontras.",
  },
  ...additions,
] as const;
export type Design = {
  source?: string;
  tip?: string;
  complexity?: string;
  id: string;
  title: string;
  category: string;
  price: number;
  style: string;
  material: string;
  detail: string;
};
export const designById = (id: string) =>
  catalog.find((item) => item.id === id);
export { looks } from "./editorial.ts";
export const makers: Maker[] = [
  {
    id: "sari",
    material: "Batik",
    bio: "Perca batik dan jahit aplikasi dengan motif yang diselaraskan di setiap sambungan.",
    sponsor: true,
    name: "Jahit Bu Sari",
    area: "Lowokwaru",
    skill: "Batik & aplikasi perca",
    portfolio: ["kawung", "skirt", "ikat"],
    fee: 55000,
    days: "3–5",
  },
  {
    id: "perca",
    material: "Denim",
    bio: "Spesialis denim tebal, penguatan sambungan dan tas dari jeans lama.",
    sponsor: false,
    name: "Studio Perca",
    area: "Klojen",
    skill: "Denim & reparasi",
    portfolio: ["boro", "kawung", "vest"],
    fee: 65000,
    days: "4–6",
  },
  {
    id: "rani",
    material: "Katun",
    bio: "Fokus pada sulam tangan, siluet baru dan penyesuaian ukuran.",
    sponsor: false,
    name: "Ruang Rani",
    area: "Sukun",
    skill: "Sulam & potong ulang",
    portfolio: ["sage", "lurik", "botani"],
    fee: 50000,
    days: "3–4",
  },
  {
    id: "maya",
    name: "Rajut Maya",
    area: "Blimbing",
    material: "Katun",
    skill: "Rajut & bordir",
    bio: "Merangkai ulang rajutan dan menutup bagian aus dengan sulaman kecil.",
    portfolio: ["rajut", "botani", "sage"],
    fee: 45000,
    days: "5–7",
    sponsor: false,
  },
  {
    id: "intan",
    name: "Tenun Intan",
    material: "Tenun",
    area: "Blimbing",
    skill: "Tenun & aplikasi perca",
    bio: "Menyatukan tenun ikat dengan kemeja dan aksesori sehari-hari.",
    portfolio: ["ikat", "skirt", "lurik"],
    fee: 70000,
    days: "5–6",
    sponsor: false,
  },
  {
    id: "budi",
    name: "Jas Budi",
    material: "Katun",
    area: "Kedungkandang",
    skill: "Blazer & permak",
    bio: "Membentuk ulang blazer lama menjadi rompi dengan detail jahitan tangan.",
    portfolio: ["vest", "sage", "kawung"],
    fee: 80000,
    days: "4–7",
    sponsor: false,
  },
  ...ateliers,
];
export type Maker = Omit<(typeof ateliers)[number], "reviews"> & {
  reviews?: (typeof ateliers)[number]["reviews"];
};
export const makerById = (id: string) => makers.find((item) => item.id === id);
export const samples = [
  { id: "jaket", label: "Jaket denim" },
  { id: "kemeja", label: "Kemeja putih" },
  { id: "jeans", label: "Celana jeans" },
  { id: "batik-shirt", label: "Kemeja batik" },
  { id: "tee", label: "Kaos polos" },
  { id: "old-botani", label: "Sweater krem" },
  { id: "old-lurik", label: "Kemeja garis" },
  { id: "old-vest", label: "Blazer arang" },
];
export const materials = ["Batik", "Tenun", "Denim", "Katun"];
export const styles = [
  "Kasual",
  "Streetwear",
  "Minimalis",
  "Romantis",
  "Artisan",
  "Heritage",
  "Vintage",
  "Tailoring",
];
export const changes = [
  "Potong pendek",
  "Tambah saku",
  "Ubah lengan",
  "Pasang perca",
  "Buat tas",
  "Buat rok",
];
export const rupiah = (value: number) => "Rp" + value.toLocaleString("id-ID");
