// Gemeinsame Bauteile für Züge: Lok, Emil, Abfahrt, Umrangieren.

import { escape, klang, warte } from '../assets/js/app.js';

export const LOK = `
<svg class="lok" viewBox="0 0 130 92" aria-hidden="true">
  <rect x="2" y="8" width="50" height="10" rx="3" fill="#24463c"/>
  <rect x="6" y="16" width="42" height="50" rx="4" fill="#2f6b5a"/>
  <rect x="13" y="24" width="28" height="22" rx="4" fill="#d8eefa"/>
  <text x="27" y="43" font-size="19" text-anchor="middle">🫏</text>
  <rect x="44" y="34" width="74" height="32" rx="11" fill="#3d8a73"/>
  <rect x="48" y="40" width="66" height="4" rx="2" fill="#e7b84a"/>
  <rect x="96" y="14" width="13" height="22" rx="2" fill="#24463c"/>
  <rect x="92" y="9" width="21" height="7" rx="3" fill="#24463c"/>
  <circle cx="72" cy="32" r="7" fill="#e7b84a"/>
  <circle cx="121" cy="48" r="5" fill="#ffe9a8"/>
  <rect x="14" y="64" width="100" height="6" rx="3" fill="#24463c"/>
  <circle cx="28" cy="74" r="13" fill="#333"/><circle cx="28" cy="74" r="4" fill="#aaa"/>
  <circle cx="70" cy="78" r="9" fill="#333"/><circle cx="70" cy="78" r="3" fill="#aaa"/>
  <circle cx="98" cy="78" r="9" fill="#333"/><circle cx="98" cy="78" r="3" fill="#aaa"/>
  <rect x="26" y="72" width="74" height="3" rx="1.5" fill="#888"/>
</svg>`;

export const DEKO = ['🌷', '🪴', '🪑', '🏮', '🐦', '🌻', '🐈', '🕰️', '🌳', '🧺', '🦆', '🍎', '🎈', '🐌', '⛲', '🦔', '🍄', '🐝', '🌈', '🎐', '🐿️', '🪁', '🧸', '🌵'];

const LOB = ['Schön!', 'Genau.', 'Passt!', 'Prima.', 'Sehr gut.', 'Stimmt!'];
export const lob = () => LOB[Math.floor(Math.random() * LOB.length)];

/** Emil sagt etwas. stimmung: '' | 'gut' | 'hmm' */
export function emil(el, text, stimmung = '') {
  el.innerHTML = `<span class="emil" aria-hidden="true">🫏</span><p class="sprechblase ${stimmung}" role="status">${text}</p>`;
}

/** Der Zug fährt nach rechts aus dem Bild, mit Dampfwölkchen. */
export async function abfahrt(zugEl) {
  klang.pfiff();
  const lok = zugEl.querySelector('.lok');
  const dampf = setInterval(() => {
    if (!lok) return;
    const r = lok.getBoundingClientRect();
    const p = document.createElement('span');
    p.className = 'dampf';
    p.style.left = `${r.left + r.width * 0.78}px`;
    p.style.top = `${r.top}px`;
    document.body.append(p);
    setTimeout(() => p.remove(), 1600);
  }, 180);
  await warte(500);
  zugEl.classList.add('faehrt');
  await warte(2600);
  clearInterval(dampf);
}

/**
 * Ordnet Wagen in einem Behälter neu an und lässt sie sanft an den neuen Platz rollen.
 * `schluessel` ist die gewünschte Reihenfolge der data-key-Werte.
 */
export function rangiere(behaelter, schluessel, vor) {
  const skala = Number(behaelter.style.getPropertyValue('--skala')) || 1;
  const wagen = new Map([...behaelter.querySelectorAll(':scope > .wagen')].map((e) => [e.dataset.key, e]));
  const alt = new Map([...wagen].map(([k, e]) => [k, e.getBoundingClientRect()]));
  const anker = behaelter.querySelector(':scope > .lok-halter');
  for (const k of schluessel) behaelter.insertBefore(wagen.get(k), anker);
  for (const [k, e] of wagen) {
    const a = alt.get(k);
    const b = e.getBoundingClientRect();
    e.style.transition = 'none';
    e.style.transform = `translate(${(a.left - b.left) / skala}px, ${(a.top - b.top) / skala}px)`;
  }
  behaelter.getBoundingClientRect();
  for (const e of wagen.values()) {
    e.style.transition = `transform ${vor ?? 900}ms cubic-bezier(.45,0,.25,1)`;
    e.style.transform = '';
  }
}

export function anzeigetafel(el, { oben = '', text, zeichen = null }) {
  const stempel = zeichen === null ? '' : `<span class="stempel ${zeichen ? 'gut' : 'schief'}">${zeichen ? '✓ klingt richtig' : '✗ klingt schief'}</span>`;
  el.innerHTML = `
    ${oben ? `<div class="tafel-oben">${oben}</div>` : ''}
    <div class="tafel-text">${escape(text)}</div>
    ${stempel}`;
}

/** Verkleinert einen langen Zug, bis er in eine Zeile passt. */
export function einpassen(zug) {
  zug.style.setProperty('--skala', '1');
  const verfuegbar = zug.parentElement.clientWidth;
  const noetig = zug.scrollWidth;
  const skala = noetig > verfuegbar ? Math.max(0.5, (verfuegbar - 4) / noetig) : 1;
  zug.style.setProperty('--skala', skala.toFixed(3));
}
