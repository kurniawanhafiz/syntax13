#!/usr/bin/env python3
"""Perkecil foto mentah dan ubah ke WebP supaya web tetap ringan.

Letakkan foto mentah di:
  foto-asli/anggota/<nama-lengkap>.jpg        -> assets/anggota/<nama-lengkap>.webp  (kotak 256 px)
  foto-asli/galeri/<album>/*.jpg              -> assets/galeri/<album>/1.webp, 2.webp, ...  (maks 1600 px)
                                                 + assets/galeri/<album>/thumbs/1.webp, ... (480 px, untuk carousel)

Lalu jalankan:  python tools/optimize_images.py
Perlu Pillow:   pip install pillow   (untuk foto HEIC iPhone: pip install pillow-heif)

Metadata foto (termasuk lokasi GPS) tidak ikut disimpan.
"""
import re
import sys
import unicodedata
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit('Pillow belum terpasang. Jalankan:  pip install pillow')
try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'foto-asli'
ASSETS = ROOT / 'assets'
EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'}

GALLERY_MAX_SIDE, GALLERY_QUALITY = 1600, 80
THUMB_MAX_SIDE, THUMB_QUALITY = 480, 72
AVATAR_SIZE, AVATAR_QUALITY = 256, 82


def slugify(text):
    """Harus sama dengan slugify() di js/utils/slug.js."""
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


def natural_key(path):
    return [int(part) if part.isdigit() else part.lower() for part in re.split(r'(\d+)', path.name)]


def list_images(folder):
    return sorted((p for p in folder.iterdir() if p.suffix.lower() in EXTENSIONS), key=natural_key)


def load(path):
    image = ImageOps.exif_transpose(Image.open(path))  # putar sesuai orientasi HP
    return image.convert('RGB')


def kb(path):
    return f'{path.stat().st_size / 1024:.0f} KB'


def known_names():
    """Nama dari data/*.js, untuk memeriksa salah ketik pada nama file foto."""
    names = set()
    for name in ('members.js', 'structure.js'):
        text = (ROOT / 'data' / name).read_text(encoding='utf-8')
        names |= set(re.findall(r'name: "([^"]+)"', text)) | set(re.findall(r'person\("([^"]+)"', text))
    return {slugify(n): n for n in names}


def album_sizes():
    text = (ROOT / 'data' / 'gallery.js').read_text(encoding='utf-8')
    return {folder: int(count) for folder, count in re.findall(r'folder: "([^"]+)", photos: (\d+)', text)}


def do_gallery():
    base = SOURCE / 'galeri'
    if not base.is_dir():
        return
    expected = album_sizes()
    for album in sorted(p for p in base.iterdir() if p.is_dir()):
        images = list_images(album)
        if not images:
            continue
        if album.name not in expected:
            print(f'  ! Album "{album.name}" belum ada di data/gallery.js, foto tidak tampil sebelum ditambahkan.')
        out = ASSETS / 'galeri' / album.name
        out.mkdir(parents=True, exist_ok=True)
        (out / 'thumbs').mkdir(exist_ok=True)
        for stale in [*out.glob('*.webp'), *(out / 'thumbs').glob('*.webp')]:
            if stale.stem.isdigit():
                stale.unlink()  # hasil lama dihapus supaya nomor tidak bentrok
        done = 0
        for number, source in enumerate(images, 1):
            try:
                image = load(source)
                image.thumbnail((GALLERY_MAX_SIDE, GALLERY_MAX_SIDE), Image.LANCZOS)
                target = out / f'{number}.webp'
                image.save(target, 'WEBP', quality=GALLERY_QUALITY, method=6)
                small = image.copy()
                small.thumbnail((THUMB_MAX_SIDE, THUMB_MAX_SIDE), Image.LANCZOS)
                small.save(out / 'thumbs' / f'{number}.webp', 'WEBP', quality=THUMB_QUALITY, method=6)
                print(f'  {source.name}: {source.stat().st_size / 1024:.0f} KB -> {target.name} {kb(target)}')
                done += 1
            except Exception as error:
                print(f'  ! {source.name} dilewati: {error}')
        want = expected.get(album.name)
        note = '' if want in (None, done) else f'  <- ubah photos: {want} menjadi {done} di data/gallery.js'
        print(f'Album {album.name}: {done} foto{note}')


def do_avatars():
    base = SOURCE / 'anggota'
    if not base.is_dir():
        return
    out = ASSETS / 'anggota'
    out.mkdir(parents=True, exist_ok=True)
    names = known_names()
    for source in list_images(base):
        slug = slugify(source.stem)
        try:
            image = ImageOps.fit(load(source), (AVATAR_SIZE, AVATAR_SIZE), Image.LANCZOS, centering=(0.5, 0.3))
            target = out / f'{slug}.webp'
            image.save(target, 'WEBP', quality=AVATAR_QUALITY, method=6)
            warn = '' if slug in names else '   ! nama ini tidak cocok dengan siapa pun di data/'
            print(f'  {source.name}: {source.stat().st_size / 1024:.0f} KB -> {target.name} {kb(target)}{warn}')
        except Exception as error:
            print(f'  ! {source.name} dilewati: {error}')

    slugs = sorted(p.stem for p in out.glob('*.webp'))
    lines = ',\n'.join(f"  '{s}'" for s in slugs)
    (ROOT / 'data' / 'photos.js').write_text(
        '// DIBUAT OTOMATIS oleh tools/optimize_images.py. Jangan diedit.\n'
        '// Daftar foto anggota yang sudah ada di assets/anggota/ (nama file tanpa .webp).\n'
        f'export const photoSlugs = new Set([{chr(10) + lines + chr(10) if slugs else ""}]);\n',
        encoding='utf-8')
    missing = [name for slug, name in names.items() if slug not in slugs]
    print(f'Foto anggota: {len(slugs)} tersedia, {len(missing)} orang belum punya foto.')


if __name__ == '__main__':
    if not SOURCE.is_dir():
        sys.exit('Folder foto-asli/ belum ada. Buat foto-asli/anggota/ dan foto-asli/galeri/<album>/ lalu isi foto.')
    do_avatars()
    do_gallery()
    print('Selesai. Commit folder assets/ dan data/photos.js, lalu push.')
