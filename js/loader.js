import { $ } from './utils/dom.js';
import { prefersReducedMotion } from './utils/motion.js';

const MIN_SHOW = 650;   // ms since the page request: long enough to see the animation, short enough not to nag
const MAX_WAIT = 6000;  // ms: a slow CDN never keeps the visitor behind the loading screen

const wait = ms => new Promise(resolve => setTimeout(resolve, Math.max(0, ms)));

/** Current width (0 to 1) of the progress bar, which is being animated by CSS. */
function barProgress(bar) {
  try { return new DOMMatrix(getComputedStyle(bar).transform).a; } catch (error) { return 0.5; }
}

/**
 * Loading screen shown on every page (markup is in each HTML file so it appears before any script loads).
 * It leaves once the page, three.js, GSAP and fonts have loaded, but not before MIN_SHOW.
 * Returns a promise that resolves the moment the screen starts fading out, so entrance animations can begin then.
 */
export function runLoader() {
  const loader = $('#loader');
  if (!loader) return Promise.resolve();
  if (prefersReducedMotion) { loader.remove(); return Promise.resolve(); }

  const loaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(resolve => addEventListener('load', resolve, { once: true }));
  const resources = Promise.all([loaded, document.fonts?.ready]);

  return Promise.all([
    Promise.race([resources, wait(MAX_WAIT - performance.now())]),
    wait(MIN_SHOW - performance.now())
  ]).then(async () => {
    const bar = $('.ld-bar b', loader);
    const current = barProgress(bar);
    bar.style.animation = 'none';
    bar.style.transform = `scaleX(${current})`;
    void bar.offsetWidth; // apply the frozen value before animating from it
    bar.style.transition = 'transform .25s ease-out';
    bar.style.transform = 'scaleX(1)';
    await wait(300);
    loader.classList.add('out');
    setTimeout(() => loader.remove(), 600);
  });
}
