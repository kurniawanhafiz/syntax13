/**
 * Photo viewer for the gallery: tap a photo to see it large.
 * Pop-up card. Close: X button, Esc, tap the dark area around it, swipe down, or the phone's Back button.
 * Change photo: arrow buttons, keyboard arrows, or swipe left/right.
 * Zoom: pinch, double tap / double click, mouse wheel, or + and - keys. Drag to move a zoomed photo.
 */
import { el } from './utils/dom.js';
import { t } from './i18n.js';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const SWIPE_DISTANCE = 60;
const CLOSE_DISTANCE = 100;

let root, stage, img, note, spin, heading, caption, closeButton, prevButton, nextButton;
let items = [];
let index = 0;
let title = '';
let opener = null;
let isOpen = false;
let consumedPop = false;
let loadToken = 0;

let scale = 1;
let moveX = 0;
let moveY = 0;
const pointers = new Map();
let gesture = null;
let lastTap = { time: 0, x: 0, y: 0 };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function iconButton(className, symbol) {
  const button = el('button', `lb-btn ${className}`, symbol);
  button.type = 'button';
  return button;
}

function build() {
  root = el('div', 'lb');
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');

  stage = el('div', 'lb-stage');
  img = el('img', 'lb-img');
  img.draggable = false;
  img.alt = '';
  note = el('p', 'lb-note');
  note.hidden = true;
  spin = el('div', 'lb-spin');
  spin.setAttribute('role', 'status');
  stage.append(img, note, spin);

  closeButton = iconButton('lb-close', '×');
  prevButton = iconButton('lb-prev', '‹');
  nextButton = iconButton('lb-next', '›');
  heading = el('p', 'lb-title');
  caption = el('p', 'lb-count');
  caption.setAttribute('aria-live', 'polite');

  const card = el('div', 'lb-card');
  const top = el('div', 'lb-top');
  top.append(heading, closeButton);
  const bottom = el('div', 'lb-bottom');
  bottom.append(prevButton, caption, nextButton);
  card.append(top, stage, bottom);

  root.append(card);
  document.body.append(root);
  root.addEventListener('click', event => { if (event.target === root) closeFromUI(); }); // dark area around the pop-up

  closeButton.onclick = closeFromUI;
  prevButton.onclick = () => go(index - 1);
  nextButton.onclick = () => go(index + 1);

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('pointercancel', onPointerUp);
  stage.addEventListener('wheel', onWheel, { passive: false });
  stage.addEventListener('contextmenu', event => { if (event.target === img) event.preventDefault(); });
}

/* ---------- transform ---------- */

function applyTransform(animate = false) {
  img.classList.toggle('anim', animate);
  img.style.transform = `translate(${moveX}px, ${moveY}px) scale(${scale})`;
}

/** Size the photo really occupies inside the stage (the <img> itself fills the stage, the photo is letterboxed in it). */
function fitted() {
  const stageW = stage.clientWidth;
  const stageH = stage.clientHeight;
  const { naturalWidth: w, naturalHeight: h } = img;
  if (!w || !h) return { w: stageW, h: stageH };
  const k = Math.min(stageW / w, stageH / h);
  return { w: w * k, h: h * k };
}

function limitMove() {
  if (scale <= 1) { moveX = 0; moveY = 0; return; }
  const size = fitted();
  const maxX = Math.max(0, (size.w * scale - stage.clientWidth) / 2);
  const maxY = Math.max(0, (size.h * scale - stage.clientHeight) / 2);
  moveX = clamp(moveX, -maxX, maxX);
  moveY = clamp(moveY, -maxY, maxY);
}

/** Zoom to newScale while keeping the point (px, py), measured from the stage centre, still under the finger. */
function zoomAround(newScale, px, py) {
  const next = clamp(newScale, 1, MAX_SCALE);
  const ratio = next / scale;
  moveX = px - (px - moveX) * ratio;
  moveY = py - (py - moveY) * ratio;
  scale = next;
  limitMove();
}

function fromCentre(clientX, clientY) {
  const box = stage.getBoundingClientRect();
  return { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 };
}

function resetZoom(animate = false) {
  scale = 1; moveX = 0; moveY = 0;
  applyTransform(animate);
  root.classList.remove('zoomed');
}

function toggleZoom(clientX, clientY) {
  if (scale > 1) {
    resetZoom(true);
  } else {
    const point = fromCentre(clientX, clientY);
    zoomAround(DOUBLE_TAP_SCALE, point.x, point.y);
    applyTransform(true);
    root.classList.add('zoomed');
  }
}

/* ---------- showing photos ---------- */

function preload(position) {
  if (position < 0 || position >= items.length) return;
  new Image().src = items[position].full;
}

/**
 * Show the small thumbnail at once (it is usually already cached from the carousel), spin while the large
 * photo downloads, then swap it in. A fast connection never sees the spinner (it waits 150 ms before appearing).
 */
function show(direction = 0) {
  const token = ++loadToken;
  const { full, thumb } = items[index];

  note.hidden = true;
  img.hidden = false;
  resetZoom(false);
  img.style.animation = 'none';
  void img.offsetWidth; // restart the slide-in animation
  img.style.animation = '';
  img.dataset.dir = String(direction);
  img.alt = `${title} ${index + 1}`;

  root.classList.add('busy');
  spin.ariaLabel = t('Memuat foto', 'Loading photo');
  img.classList.add('loading'); // stays invisible until the thumbnail or the full photo can be drawn
  img.onerror = null;
  img.onload = () => { if (token === loadToken) img.classList.remove('loading'); };
  img.removeAttribute('src');
  if (thumb) img.src = thumb;

  const loader = new Image();
  loader.onload = () => {
    if (token !== loadToken) return;
    img.src = full;
    img.classList.remove('loading');
    root.classList.remove('busy');
    preload(index + 1);
    preload(index - 1);
  };
  loader.onerror = () => {
    if (token !== loadToken) return;
    root.classList.remove('busy');
    if (img.classList.contains('loading') || !img.naturalWidth) { // not even the thumbnail is there
      img.hidden = true;
      note.hidden = false;
      note.textContent = t('Foto menyusul ', 'Photo coming soon ') + (index + 1);
    }
  };
  loader.src = full;

  heading.textContent = title;
  caption.textContent = `${index + 1} / ${items.length}`;
  prevButton.disabled = index === 0;
  nextButton.disabled = index === items.length - 1;
}

function go(position) {
  if (position < 0 || position >= items.length || position === index) return;
  const direction = position > index ? 1 : -1;
  index = position;
  show(direction);
}

/* ---------- pointer gestures ---------- */

function startDrag(pointer, target, moved = false) {
  gesture = { type: 'drag', x0: pointer.x, y0: pointer.y, startX: moveX, startY: moveY, axis: '', moved, target };
}

function pinchState() {
  const [a, b] = [...pointers.values()];
  return { distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function onPointerDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pointers.size === 2) {
    const pinch = pinchState();
    gesture = { type: 'pinch', startDistance: pinch.distance, startScale: scale, lastX: pinch.x, lastY: pinch.y };
  } else if (pointers.size === 1) {
    startDrag(pointers.get(event.pointerId), event.target);
  }
}

function onPointerMove(event) {
  if (!pointers.has(event.pointerId) || !gesture) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (gesture.type === 'pinch' && pointers.size >= 2) {
    const pinch = pinchState();
    const point = fromCentre(pinch.x, pinch.y);
    zoomAround(gesture.startScale * (pinch.distance / gesture.startDistance), point.x, point.y);
    moveX += pinch.x - gesture.lastX;
    moveY += pinch.y - gesture.lastY;
    gesture.lastX = pinch.x;
    gesture.lastY = pinch.y;
    limitMove();
    applyTransform();
    root.classList.toggle('zoomed', scale > 1);
    return;
  }

  if (gesture.type !== 'drag') return;
  const dx = event.clientX - gesture.x0;
  const dy = event.clientY - gesture.y0;
  if (!gesture.moved && Math.hypot(dx, dy) < 8) return;
  gesture.moved = true;

  if (scale > 1) {
    moveX = gesture.startX + dx;
    moveY = gesture.startY + dy;
    limitMove();
    applyTransform();
    return;
  }

  // not zoomed: the first direction decides between swiping to another photo and swiping down to close
  if (!gesture.axis) gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  if (gesture.axis === 'x') {
    const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === items.length - 1);
    moveX = atEdge ? dx * 0.25 : dx;
    moveY = 0;
  } else {
    moveX = 0;
    moveY = Math.max(0, dy);
  }
  applyTransform();
}

function onPointerUp(event) {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  const ended = gesture;

  if (ended?.type === 'pinch') {
    if (scale < 1.05) resetZoom(true); else limitMove();
    applyTransform(true);
    root.classList.toggle('zoomed', scale > 1);
    gesture = null;
    // one finger left on the screen: carry on as a drag so the photo does not jump
    if (pointers.size === 1) startDrag([...pointers.values()][0], null, true);
    return;
  }
  if (!ended || ended.type !== 'drag' || pointers.size) return;
  gesture = null;

  if (!ended.moved) { handleTap(event, ended.target); return; }
  if (scale > 1) return;

  const dx = event.clientX - ended.x0;
  const dy = event.clientY - ended.y0;
  if (ended.axis === 'x' && Math.abs(dx) > SWIPE_DISTANCE) {
    const before = index;
    go(index + (dx < 0 ? 1 : -1));
    if (index !== before) return;
  } else if (ended.axis === 'y' && dy > CLOSE_DISTANCE) {
    closeFromUI();
    return;
  }
  moveX = 0; moveY = 0; // spring back
  applyTransform(true);
}

function handleTap(event, target) {
  const now = performance.now();
  const near = Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30;
  if (target === img && now - lastTap.time < 320 && near) {
    lastTap = { time: 0, x: 0, y: 0 };
    toggleZoom(event.clientX, event.clientY);
    return;
  }
  lastTap = { time: now, x: event.clientX, y: event.clientY };
}

function onWheel(event) {
  event.preventDefault();
  const point = fromCentre(event.clientX, event.clientY);
  zoomAround(scale * Math.exp(-event.deltaY * 0.0015), point.x, point.y);
  applyTransform();
  root.classList.toggle('zoomed', scale > 1);
}

/* ---------- keyboard, focus, history ---------- */

function onKeyDown(event) {
  if (event.key === 'Escape') { event.preventDefault(); closeFromUI(); }
  else if (event.key === 'ArrowLeft') go(index - 1);
  else if (event.key === 'ArrowRight') go(index + 1);
  else if (event.key === '+' || event.key === '=') { zoomAround(scale * 1.4, 0, 0); applyTransform(true); root.classList.toggle('zoomed', scale > 1); }
  else if (event.key === '-') { zoomAround(scale / 1.4, 0, 0); applyTransform(true); root.classList.toggle('zoomed', scale > 1); }
  else if (event.key === '0') resetZoom(true);
  else if (event.key === 'Tab') {
    const buttons = [closeButton, prevButton, nextButton].filter(button => !button.disabled);
    const position = buttons.indexOf(document.activeElement);
    event.preventDefault();
    buttons[(position + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
  }
}

function lock() { document.documentElement.classList.add('lb-lock'); }
function unlock() { document.documentElement.classList.remove('lb-lock'); }

function finishClose() {
  if (!isOpen) return;
  isOpen = false;
  root.hidden = true;
  pointers.clear();
  gesture = null;
  loadToken++; // cancels any download still being waited for
  root.classList.remove('busy');
  img.onload = img.onerror = null;
  img.removeAttribute('src');
  document.removeEventListener('keydown', onKeyDown);
  unlock();
  opener?.focus?.({ preventScroll: true });
  opener = null;
}

/** Closing goes through history.back() so the phone's Back button and the X button behave the same. */
function closeFromUI() {
  if (!isOpen) return;
  if (history.state?.lightbox) history.back();
  else finishClose();
}

// registered at load time, so it runs before the language switcher's own popstate handler
addEventListener('popstate', () => {
  if (isOpen) { consumedPop = true; finishClose(); }
});

/** The language switcher asks this first: true means the Back press only closed the photo viewer. */
export function popWasForLightbox() {
  const value = consumedPop;
  consumedPop = false;
  return value;
}

/**
 * @param {{ photos: {full: string, thumb?: string}[], index: number, title: string, trigger?: HTMLElement }} options
 */
export function openLightbox({ photos, index: start = 0, title: albumTitle = '', trigger = null }) {
  if (!photos?.length) return;
  if (!root) build();

  items = photos;
  index = clamp(start, 0, photos.length - 1);
  title = albumTitle;
  opener = trigger;

  root.setAttribute('aria-label', albumTitle);
  closeButton.ariaLabel = t('Tutup', 'Close');
  prevButton.ariaLabel = t('Foto sebelumnya', 'Previous photo');
  nextButton.ariaLabel = t('Foto berikutnya', 'Next photo');

  isOpen = true;
  root.hidden = false;
  lock();
  history.pushState({ ...history.state, lightbox: true }, '');
  document.addEventListener('keydown', onKeyDown);
  show(0);
  closeButton.focus({ preventScroll: true });
}
