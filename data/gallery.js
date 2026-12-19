// Album galeri, urut kronologi. Foto dibuat otomatis oleh tools/optimize_images.py:
//   foto-asli/galeri/<folder>/  ->  assets/galeri/<folder>/1.webp, 2.webp, ...
// photos = jumlah foto yang ditampilkan di album (ubah kalau jumlahnya bukan 9).

export const albums = [
  { folder: "pra-pkkmb", photos: 9, title: { id: "Pra PKKMB", en: "Pre-PKKMB" } },
  { folder: "hari-1", photos: 19, title: { id: "Hari Pertama PKKMB", en: "PKKMB Day One" } },
  { folder: "hari-2", photos: 18, title: { id: "Hari Kedua PKKMB", en: "PKKMB Day Two" } },
  { folder: "hari-3", photos: 7, title: { id: "Hari Ketiga PKKMB", en: "PKKMB Day Three" } },
  { folder: "hari-4", photos: 11, title: { id: "Hari Keempat PKKMB", en: "PKKMB Day Four" } },
  { folder: "latihan-msf", photos: 43, title: { id: "Latihan MSF", en: "MSF Rehearsal" } },
  { folder: "msf-17-agustus", photos: 20, title: { id: "MSF 17 Agustus (Penutupan)", en: "MSF 17 August (Closing)" } }
];
