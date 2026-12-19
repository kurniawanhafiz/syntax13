# Syntax 13: situs PKKMB FMIPA Universitas Riau 2026

Situs statis (HTML, CSS, JavaScript) dengan animasi three.js dan GSAP. Tidak ada proses build, jadi isi repo ini langsung bisa di-deploy ke Vercel.

## Struktur folder

```
syntax13/
├── index.html, tentang.html, struktur.html, yel.html, galeri.html, lagu.html   # Bahasa Indonesia
├── en/                  # Bahasa Inggris: index, about, structure, chants, gallery, songs
├── 404.html             # halaman "tidak ditemukan"
├── data/                # SEMUA isi yang sering diubah ada di sini
│   ├── members.js       # anggota dan mentor
│   ├── structure.js     # struktur kepengurusan
│   ├── chants.js        # yel-yel dan jargon
│   ├── gallery.js       # album galeri
│   └── photos.js        # dibuat otomatis oleh tools/optimize_images.py
├── js/                  # kode situs (modul ES): main.js, render.js, loader.js (layar loading), lightbox.js (zoom galeri), animations.js, three/ ...
├── css/style.css
├── assets/              # logo, gambar OG, foto yang sudah dioptimasi
├── tools/               # serve.py (server lokal) dan optimize_images.py
├── foto-asli/           # (tidak ikut git) foto mentah dari HP
├── vercel.json          # alamat tanpa .html, header keamanan, cache
├── .vercelignore        # file yang tidak ikut di-deploy (foto-asli, tools)
├── sitemap.xml, robots.txt
```

Halaman Inggris ada di `/en/` karena itu cara yang direkomendasikan Google untuk situs dua bahasa (alamat berbeda per bahasa, dihubungkan lewat `hreflang`).

## Menjalankan di komputer sendiri

Situs memakai modul ES, jadi **tidak bisa dibuka dengan klik dua kali** (`file://`). Jalankan:

```
python tools/serve.py
```

lalu buka http://localhost:8000. Link di dalam situs memakai `.html` supaya `python -m http.server` biasa juga bisa dipakai. Setelah deploy, Vercel menampilkannya tanpa `.html` (`cleanUrls` di `vercel.json`; alamat berakhiran `.html` otomatis dialihkan ke versi bersihnya) (canonical, hreflang, dan sitemap sudah memakai alamat bersih). Butuh internet karena three.js dan GSAP dimuat dari CDN.

## Mengisi data

Semua teks ada di folder `data/`, tidak perlu menyentuh HTML.

- **Anggota** (`data/members.js`): isi `name`, `major` (jurusan), `program` (prodi), `instagram` (tanpa @), `quote`, `song`, `songUrl`. Kolom yang kosong otomatis tidak ditampilkan. Pencarian di halaman struktur mencakup nama, jurusan, dan prodi.
- **Pengurus** (`data/structure.js`): jurusan dan prodi tiap pengurus masih kosong, isi di sini.
- **Yel-yel** (`data/chants.js`), **album** (`data/gallery.js`): ikuti pola yang sudah ada.

## Foto

Foto mentah dari HP berukuran besar. Jangan dimasukkan langsung. Pakai skrip yang memperkecilnya jadi WebP dan menghapus lokasi GPS dari foto.

1. `pip install pillow` (sekali saja; untuk foto HEIC iPhone tambah `pillow-heif`).
2. Taruh foto di:
   - `foto-asli/anggota/Nama Lengkap.jpg`: nama file harus sama dengan `name` di data (huruf besar/kecil dan spasi bebas).
   - `foto-asli/galeri/<album>/` dengan `<album>` = `pra-pkkmb`, `hari-1`, `hari-2`, `hari-3`, `hari-4`, `latihan-msf`, atau `msf-17-agustus`. Urutan foto mengikuti urutan nama file.
3. Jalankan `python tools/optimize_images.py`.
4. Foto anggota langsung terpasang otomatis. Untuk galeri, samakan `photos` di `data/gallery.js` dengan jumlah foto yang dilaporkan skrip.
5. Commit folder `assets/` dan `data/photos.js` (folder `foto-asli/` sengaja tidak ikut).

Hasil: foto anggota 256 px (sekitar 10 KB), foto galeri maksimum 1600 px (sekitar 150 sampai 250 KB, cukup tajam saat diperbesar) plus thumbnail 480 px di `thumbs/` (sekitar 20 KB) yang dipakai carousel supaya halaman cepat dimuat. Jika folder `thumbs/` belum ada, carousel otomatis memakai foto besar.

## Deploy (Vercel)

1. Push repo ini ke GitHub, lalu di vercel.com buka **Add New > Project** dan import repo ini. Framework Preset: **Other**. Build Command dan Output Directory dibiarkan kosong (alamat bersih, header, dan cache sudah diatur `vercel.json`).
2. Setelah deploy, cek dulu di alamat `*.vercel.app`: `/tentang` dan `/tentang.html` sama-sama terbuka (yang kedua dialihkan ke `/tentang`), `/en/about` terbuka, dan alamat ngawur seperti `/abc` menampilkan halaman 404 kita.
3. Tambahkan domain: **Settings > Domains > Add**, isi `syntax13.my.id`. Subdomain `s` dan `links` ditambahkan di proyek masing-masing (repo `syntax13-shortener` dan `syntax13-links`), jadi buat ketiga proyek dan tambahkan domainnya dulu sebelum langkah 4.
4. Pindah DNS dari Netlify ke Vercel DNS:
   1. Di Netlify DNS, catat semua record yang ada. Yang paling penting: record TXT verifikasi Google Search Console, dan MX kalau domain dipakai untuk email.
   2. Di Vercel, buka **Domains > syntax13.my.id > DNS Records**, lalu buat ulang record yang dicatat tadi. Record untuk `syntax13.my.id`, `s`, dan `links` dibuat otomatis begitu domain terpasang di proyeknya.
   3. Di tempat domain `.my.id` didaftarkan (registrar), ganti nameserver menjadi `ns1.vercel-dns.com` dan `ns2.vercel-dns.com`. Propagasinya beberapa menit sampai 48 jam. Selama itu jangan hapus situs di Netlify.
   4. Setelah ketiga domain di Vercel berstatus **Valid Configuration** dan HTTPS aktif, situs lama di Netlify boleh dihapus.
5. Cek Google Search Console: pastikan verifikasi masih valid, lalu kirim ulang `https://syntax13.my.id/sitemap.xml`.

Paket Vercel Hobby (gratis) untuk proyek non-komersial seperti ini sudah cukup. Setiap push ke branch utama otomatis menjadi deploy baru.

## Tautan lain

Tombol Drive di galeri mengarah ke https://links.syntax13.my.id/ (repo `syntax13-links`).
