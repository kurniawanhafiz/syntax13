/* global ScrollTrigger */
import { $, $$ } from './utils/dom.js';
import { renderPage } from './render.js';
import { animateScroll } from './animations.js';
import { popWasForLightbox } from './lightbox.js';

/** Swap nav, main and footer with the other language's page without a reload. Falls back to a normal visit. */
async function switchLanguage(url, pushHistory) {
  let doc;
  let shownUrl = url; // the address after any redirect (Vercel serves /en/gallery for /en/gallery.html)
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.status);
    shownUrl = response.url || url;
    doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  } catch (error) {
    location.assign(url);
    return;
  }

  const savedScroll = scrollY;
  const query = $('#cari')?.value;
  const trackPositions = $$('.track').map(track => track.scrollLeft);

  if (pushHistory) history.pushState({}, '', shownUrl);
  window.ScrollTrigger?.getAll().forEach(trigger => trigger.kill());

  document.documentElement.lang = doc.documentElement.lang;
  document.title = doc.title;
  ['nav', 'main', 'footer'].forEach(selector => $(selector).replaceWith(doc.querySelector(selector)));

  const meta = 'meta[name=description], link[rel=canonical]';
  $$(meta, document.head).forEach(node => node.remove());
  document.head.append(...doc.head.querySelectorAll(meta));

  renderPage();
  if (query) { $('#cari').value = query; $('#cari').dispatchEvent(new Event('input')); }
  $$('.track').forEach((track, i) => { track.scrollLeft = trackPositions[i] || 0; });
  $$('[data-count]').forEach(node => { node.textContent = node.dataset.count; });
  scrollTo({ top: savedScroll, behavior: 'instant' });
  animateScroll({ swapped: true });
}

export function initLanguageSwitch() {
  // pin stylesheet and icon URLs so they keep working after the address bar changes
  $$('link[rel=stylesheet], link[rel=icon]').forEach(link => { link.href = link.href; });

  document.addEventListener('click', event => {
    const toggle = event.target.closest('.lang');
    if (!toggle || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    switchLanguage(toggle.href, true);
  });
  addEventListener('popstate', () => {
    if (popWasForLightbox()) return; // Back only closed the photo viewer
    switchLanguage(location.href, false);
  });
}
