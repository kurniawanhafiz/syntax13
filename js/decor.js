import { $, el } from './utils/dom.js';

const SYMBOL_COLORS = ['#7fa7d6', '#a9c6e8', '#f0d58c', '#e8dcc0'];
const SYMBOLS = ['</>', '{ }', 'π', '∑', '∫', 'λ', 'H₂O', '01', 'DNA', 'E=mc²', '√x', '#13'];

/** Twinkling stars and floating science symbols in the CSS background (.space). */
export function initDecor() {
  const stars = $('.stars');
  const symbols = $('.symbols');

  if (stars) {
    for (let i = 0; i < 90; i++) {
      const star = el('b');
      const size = Math.random() * 2 + 1;
      star.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-delay:${-Math.random() * 3}s`;
      stars.append(star);
    }
  }

  if (symbols) {
    SYMBOLS.forEach((text, i) => {
      const symbol = el('span', '', text);
      const left = i % 2 ? 80 + Math.random() * 12 : 3 + Math.random() * 12;
      symbol.style.cssText = `left:${left}%;top:${6 + i * 7.6}%;color:${SYMBOL_COLORS[i % 4]};animation-delay:${-i}s`;
      symbols.append(symbol);
    });
  }
}
