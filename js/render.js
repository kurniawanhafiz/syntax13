import { $, el, externalLink } from './utils/dom.js';
import { getLang, getRoot, t } from './i18n.js';
import { showNow } from './animations.js';
import { members, mentors } from '../data/members.js';
import { structure, officers } from '../data/structure.js';
import { chants } from '../data/chants.js';
import { albums } from '../data/gallery.js';
import { photoSlugs } from '../data/photos.js';
import { slugify } from './utils/slug.js';
import { openLightbox } from './lightbox.js';

/** Append make(item, index) for every item into the element matching selector (if this page has it). */
function fill(selector, items, make) {
  const box = $(selector);
  if (box) items.forEach((item, i) => box.append(make(item, i)));
}

function initials(name) {
  // placeholder names like "Anggota 01" show their number instead
  return name.match(/\d+$/)?.[0] || name.split(' ').map(word => word[0]).slice(0, 2).join('').toUpperCase();
}

export function personCard(person) {
  const lang = getLang();
  const card = el('div', 'card person');

  // photo: explicit path in the data file, otherwise assets/anggota/<name-slug>.webp when that file exists
  const slug = slugify(person.name);
  const photo = person.photo || (photoSlugs.has(slug) ? `assets/anggota/${slug}.webp` : '');

  let avatar = el('div', 'avatar', initials(person.name));
  if (photo) {
    const img = el('img', 'avatar');
    const fallback = avatar;
    img.src = getRoot() + photo;
    img.alt = person.name;
    img.loading = 'lazy';
    img.onerror = () => img.replaceWith(fallback); // missing file: keep the initials
    avatar = img;
  }
  card.append(avatar);

  if (person.role) card.append(el('span', 'role', person.role[lang]));
  card.append(el('h3', '', person.name));
  [person.major, person.program].filter(Boolean).forEach(text => card.append(el('p', 'study', text)));
  if (person.quote) card.append(el('p', '', `"${person.quote}"`));
  if (person.instagram) {
    const line = el('p');
    line.append(externalLink('https://instagram.com/' + encodeURIComponent(person.instagram), '@' + person.instagram));
    card.append(line);
  }
  return card;
}

function albumBlock(album) {
  const lang = getLang();
  const root = getRoot();
  const title = album.title[lang];
  const wrapper = el('div', 'album');
  const track = el('div', 'track');
  const arrows = el('div', 'arrows');

  // thumbs/N.webp is small and used in the carousel; N.webp is the large one shown in the pop-up
  const photos = Array.from({ length: album.photos }, (_, i) => ({
    full: `${root}assets/galeri/${album.folder}/${i + 1}.webp`,
    thumb: `${root}assets/galeri/${album.folder}/thumbs/${i + 1}.webp`
  }));

  photos.forEach((photo, i) => {
    const n = i + 1;
    const slide = el('button', 'slide');
    slide.type = 'button';
    slide.ariaLabel = `${t('Perbesar foto', 'Enlarge photo')} ${n}`;
    const img = el('img');
    img.alt = `${title} ${n}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.onload = () => slide.classList.add('ready');
    img.onerror = () => {
      if (img.src !== new URL(photo.full, location.href).href) { img.src = photo.full; return; } // no thumbnail yet: use the large photo
      slide.textContent = t('Foto menyusul ', 'Photo coming soon ') + n;
      slide.disabled = true;
      slide.removeAttribute('aria-label');
    };
    img.src = photo.thumb;
    slide.onclick = () => openLightbox({ photos, index: i, title, trigger: slide });
    slide.append(img);
    track.append(slide);
  });

  [['‹', -1, t('Sebelumnya', 'Previous')], ['›', 1, t('Berikutnya', 'Next')]].forEach(([symbol, direction, label]) => {
    const button = el('button', '', symbol);
    button.type = 'button';
    button.ariaLabel = label;
    button.onclick = () => track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
    arrows.append(button);
  });

  wrapper.append(el('h3', '', title), track, arrows);
  return wrapper;
}

function songItem(person) {
  const item = el('li', 'card', person.name + ': ');
  item.append(/^https:\/\//.test(person.songUrl) ? externalLink(person.songUrl, person.song) : person.song);
  return item;
}

/** Search by name, major or program. Officers stay hidden until the visitor searches. */
function setupMemberSearch() {
  const list = $('#memberList');
  if (!list) return;

  const officerCards = officers.map(person => { const card = personCard(person); card.hidden = true; list.append(card); return card; });
  const people = [...members, ...officers];
  const cards = [...list.children];
  const empty = el('p', 'empty', t('Anggota tidak ditemukan.', 'No members found.'));
  empty.hidden = true;
  list.after(empty);

  $('#cari').addEventListener('input', event => {
    const words = event.target.value.toLowerCase().split(/\s+/).filter(Boolean);
    cards.forEach((card, i) => {
      const person = people[i];
      const text = [person.name, person.major, person.program].join(' ').toLowerCase();
      card.hidden = words.length ? !words.every(word => text.includes(word)) : officerCards.includes(card);
      if (words.length) showNow(card); // results appear immediately, not after a scroll animation
    });
    empty.hidden = cards.some(card => !card.hidden);
    window.ScrollTrigger?.refresh();
  });
}

/** Fill every list this page has. Called on first load and again after every language switch. */
export function renderPage() {
  const { leader, viceLeader, core, coordinator, hid } = structure;

  fill('#mentorList', mentors, personCard);
  fill('#memberList', members, personCard);
  fill('#tree', [[leader], [viceLeader], core, [coordinator], hid], row => {
    const level = el('div', row.length > 1 ? 'level pair' : 'level');
    row.forEach(person => level.append(personCard(person)));
    return level;
  });
  fill('#yelList', chants, chant => {
    const card = el('div', 'card');
    card.append(el('h3', '', chant.title), el('pre', '', chant.text));
    return card;
  });
  fill('#albums', albums, albumBlock);

  const songs = [...officers, ...members].filter(person => person.song);
  fill('#songList', songs, songItem);
  if ($('#songList') && !songs.length) {
    $('#songList').append(el('li', 'card', t('Daftar lagu sedang dikumpulkan.', 'The song list is being collected.')));
  }

  setupMemberSearch();
}
