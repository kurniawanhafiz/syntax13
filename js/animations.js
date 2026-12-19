/* global gsap, ScrollTrigger */
import { $ } from './utils/dom.js';
import { prefersReducedMotion } from './utils/motion.js';

const canAnimate = () => !prefersReducedMotion && window.gsap && window.ScrollTrigger;

/** Cancel running animations on an element and show it as it is (used for search results). */
export function showNow(element) {
  if (!window.gsap?.killTweensOf) return;
  gsap.killTweensOf(element);
  gsap.set(element, { clearProps: 'all' });
}

/**
 * Scroll-triggered reveal animations (GSAP ScrollTrigger).
 * swapped = true after a language switch: elements already on screen are not animated again.
 */
export function animateScroll({ swapped = false } = {}) {
  if (!canAnimate()) return;
  gsap.registerPlugin(ScrollTrigger);

  const reveal = (selector, from, start = 'top 92%') => gsap.utils.toArray(selector).forEach((node, i) => {
    if (swapped && node.getBoundingClientRect().top < innerHeight) return;
    const fromVars = typeof from === 'function' ? from(i) : from;
    gsap.fromTo(node, { opacity: 0, ...fromVars }, {
      opacity: 1, x: 0, y: 0, scale: 1, rotationX: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: node, start, once: true }
    });
  });
  const fromSide = i => ({ x: i % 2 ? 60 : -60 });

  reveal('.file, h2, .sub', { x: -50 });
  reveal('.lead, .more, .follow, .ig, .credit', { y: 30 }, 'top 98%');
  reveal('.stats > div', { scale: 0.4 });
  reveal('#menu .card, .grid > .card, #mentorList .card', i => ({ y: 70, rotationX: -35, transformPerspective: 700, scale: i % 2 ? 0.92 : 1 }));
  reveal('.tree .card', { scale: 0.6, y: 40 }, 'top 88%');
  reveal('.album', fromSide);
  reveal('#songList > li', fromSide);

  // counting numbers
  if (!swapped) {
    gsap.utils.toArray('[data-count]').forEach(node => {
      const counter = { value: 0 };
      gsap.to(counter, {
        value: +node.dataset.count, duration: 1.6,
        scrollTrigger: { trigger: node, start: 'top 92%', once: true },
        onUpdate: () => { node.textContent = Math.round(counter.value); }
      });
    });
  }

  // home hero text fades and drifts up while scrolling away
  if ($('.hero')) {
    gsap.fromTo('.hero > :not(.stage)', { yPercent: 0, autoAlpha: 1 }, {
      yPercent: -35, autoAlpha: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '.hero', start: 'center 40%', end: 'bottom top', scrub: true }
    });
  }

  // reading-progress bar at the top of the screen
  gsap.fromTo('#progress', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
  ScrollTrigger.refresh();
}

/**
 * Create the progress bar, then wait for the loading screen (`ready`) before the entrance animations:
 * the home hero rises as the loader fades, and the scroll reveals start afterwards.
 */
export function initAnimations({ page, ready = Promise.resolve() }) {
  const progress = document.createElement('div');
  progress.id = 'progress';
  document.body.append(progress);

  if (page === 'home' && canAnimate()) {
    const entrance = gsap.from('.hero > :not(.stage)', {
      y: 40, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out', paused: true,
      onComplete: () => animateScroll()
    });
    ready.then(() => entrance.play());
  } else {
    ready.then(() => animateScroll());
  }
}
