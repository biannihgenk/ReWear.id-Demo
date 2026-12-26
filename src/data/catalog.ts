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
] as const;
export type Design = (typeof catalog)[number];
export const designById = (id: string) =>
  catalog.find((item) => item.id === id);
export const looks = ["ikat", "boro", "sage", "skirt"];
export const makers = [
  {
    id: "sari",
    material: "Batik",
    count: 38,
    bio: "Perca batik dan jahit aplikasi dengan motif yang diselaraskan di setiap sambungan.",
    testimonial: "Pola di saku dan bahu jaketku tersambung rapi.",
    sponsor: true,
    name: "Jahit Bu Sari",
    area: "Lowokwaru",
    rating: "4,9",
    skill: "Batik & aplikasi perca",
    portfolio: ["kawung", "skirt", "ikat"],
    fee: 55000,
    days: "3–5",
  },
  {
    id: "perca",
    material: "Denim",
    count: 24,
    bio: "Spesialis denim tebal, penguatan sambungan dan tas dari jeans lama.",
    testimonial: "Saku asli celanaku jadi bagian favorit dari tas ini.",
    sponsor: false,
    name: "Studio Perca",
    area: "Klojen",
    rating: "4,8",
    skill: "Denim & reparasi",
    portfolio: ["boro", "kawung", "vest"],
    fee: 65000,
    days: "4–6",
  },
  {
    id: "rani",
    material: "Katun",
    count: 31,
    bio: "Fokus pada sulam tangan, siluet baru dan penyesuaian ukuran.",
    testimonial: "Potongan blusnya pas dan pita sampingnya enak diatur.",
    sponsor: false,
    name: "Ruang Rani",
    area: "Sukun",
    rating: "4,9",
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
    rating: "4,7",
    count: 16,
    skill: "Rajut & bordir",
    bio: "Merangkai ulang rajutan dan menutup bagian aus dengan sulaman kecil.",
    testimonial: "Rajutan lama saya berubah jadi bolero yang ringan.",
    portfolio: ["rajut", "botani", "sage"],
    fee: 45000,
    days: "5–7",
    sponsor: false,
  },
];
export type Maker = (typeof makers)[number];
export const makerById = (id: string) => makers.find((item) => item.id === id);
export const samples = [
  { id: "jaket", label: "Jaket denim" },
  { id: "kemeja", label: "Kemeja putih" },
  { id: "jeans", label: "Celana jeans" },
];
export const materials = ["Batik", "Tenun", "Denim", "Katun"];
export const styles = ["Kasual", "Streetwear", "Minimalis", "Romantis"];
export const changes = [
  "Potong pendek",
  "Tambah saku",
  "Ubah lengan",
  "Pasang perca",
  "Buat tas",
  "Buat rok",
];
export const rupiah = (value: number) => "Rp" + value.toLocaleString("id-ID");
