// Struktur kelompok (bagan di halaman Struktur). role.id = Bahasa Indonesia, role.en = Inggris.
// Jurusan dan prodi pengurus: person("Nama", "Jurusan", "Prodi")

const person = (name, major = "", program = "") => ({
  name, major, program, photo: "", instagram: "", quote: "", song: "", songUrl: ""
});

export const structure = {
  leader: { role: { id: "Ketua", en: "Group Leader" }, ...person("Juan Sarta Ramadhan", "Kimia", "Kimia") },
  viceLeader: { role: { id: "Wakil Ketua", en: "Vice Leader" }, ...person("Kurniawan Hafiz", "Ilmu Komputer", "Sistem Informasi") },
  core: [
    { role: { id: "Sekretaris", en: "Secretary" }, ...person("Zefanya Christania Sandra Dewi", "Ilmu Komputer", "Sistem Informasi") },
    { role: { id: "Bendahara", en: "Treasurer" }, ...person("Okta Zuanesa", "Matematika", "Statistika") }
  ],
  coordinator: { role: { id: "Koordinator HID", en: "HID Coordinator" }, ...person("Ashifa Dara Yani", "Ilmu Komputer", "Manajemen Informatika") },
  hid: [
    { role: { id: "Anggota HID", en: "HID Member" }, ...person("Febri Ilham Nurkholik", "Matematika", "Statistika") },
    { role: { id: "Anggota HID", en: "HID Member" }, ...person("Ragil Ayudya", "Ilmu Komputer", "Sistem Informasi") }
  ]
};

// Semua pengurus dalam satu daftar (dipakai untuk pencarian dan daftar lagu)
export const officers = [
  structure.leader,
  structure.viceLeader,
  ...structure.core,
  structure.coordinator,
  ...structure.hid
];
