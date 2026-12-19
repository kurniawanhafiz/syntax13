import { $ } from './utils/dom.js';

/** Hamburger menu on small screens. Closes when tapping outside the menu. */
export function initMenu() {
  const setOpen = open => {
    $('.menu')?.classList.toggle('open', open);
    $('.burger')?.setAttribute('aria-expanded', open);
  };

  document.addEventListener('click', event => {
    const menu = $('.menu');
    if (!menu) return;
    if (event.target.closest('.burger')) return setOpen(!menu.classList.contains('open'));
    if (menu.classList.contains('open') && !event.target.closest('.menu')) setOpen(false);
  });
}
