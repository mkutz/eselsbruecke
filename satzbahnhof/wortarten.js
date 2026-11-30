// Gleis 1 – Verladestation: Jedes Wort kommt in den Wagen seiner Wortart.

import { escape, klang, warte } from '../assets/js/app.js';
import { WORTARTEN, passtWortart, wortform } from './logik.js';
import { LOK, emil, abfahrt, lob } from './zug.js';

export function spieleWortarten(root, { satz, stufe, fertig }) {
  const aktiv = satz.woerter.filter((w) => stufe.arten.includes(w.wa));
  const geladen = new Set();
  const fehler = new Map();
  let fehlerGesamt = 0;
  let gewaehlt = null;
  let vorbei = false;

  root.innerHTML = `
    <div class="emil-zeile" id="emil"></div>
    <section class="bahnsteig" aria-label="Bahnsteig mit Wörtern">
      <div class="kisten">
        ${satz.woerter.map((w, i) => `
          <button class="kiste ${stufe.arten.includes(w.wa) ? '' : 'beiladung'}"
                  data-idx="${w.idx}" ${stufe.arten.includes(w.wa) ? '' : 'disabled aria-hidden="true"'}>
            ${escape(wortform(w, i === 0))}
          </button>`).join('')}
        <span class="satzzeichen">${escape(satz.zeichen)}</span>
      </div>
    </section>
    <section class="zug-bereich">
      <div class="zug wortarten-zug" id="zug">
        ${stufe.arten.map((wa) => `
          <button class="wagen ziel" data-wa="${wa}" style="--farbe:${WORTARTEN[wa].farbe}">
            <span class="schild">${WORTARTEN[wa].name}</span>
            <span class="ladung"></span>
          </button>`).join('')}
        <div class="lok-halter">${LOK}</div>
      </div>
      <div class="gleis"></div>
    </section>`;

  const emilEl = root.querySelector('#emil');
  const zug = root.querySelector('#zug');
  emil(emilEl, aktiv.length === satz.woerter.length
    ? 'Lade jedes Wort in den Wagen mit der passenden Wortart. Tippe erst das Wort an, dann den Wagen – oder zieh es hinein.'
    : 'Die blassen Kisten sind schon verladen. Kümmere dich um die anderen: Tippe ein Wort an, dann den passenden Wagen.');

  const kiste = (idx) => root.querySelector(`.kiste[data-idx="${idx}"]`);

  function waehle(idx) {
    root.querySelectorAll('.kiste.gewaehlt').forEach((k) => k.classList.remove('gewaehlt'));
    gewaehlt = gewaehlt === idx ? null : idx;
    if (gewaehlt !== null) {
      kiste(idx).classList.add('gewaehlt');
      klang.tipp();
    }
  }

  async function lade(idx, wa, gezogen = false) {
    if (vorbei || geladen.has(idx)) return;
    const wort = satz.woerter[idx];
    const k = kiste(idx);
    const wagen = zug.querySelector(`.wagen[data-wa="${wa}"]`);
    root.querySelectorAll('.wagen.tipp').forEach((w) => w.classList.remove('tipp'));

    if (passtWortart(wort, wa)) {
      geladen.add(idx);
      gewaehlt = null;
      k.classList.remove('gewaehlt');
      klang.richtig();
      if (!gezogen) fliege(k, wagen);
      k.classList.add('verladen');
      const chip = document.createElement('span');
      chip.className = 'paeckchen';
      chip.textContent = wort.text;
      wagen.querySelector('.ladung').append(chip);
      wagen.classList.add('hopst');
      setTimeout(() => wagen.classList.remove('hopst'), 400);

      if (geladen.size === aktiv.length) {
        vorbei = true;
        emil(emilEl, fehlerGesamt === 0 ? 'Alles verladen – und kein einziger Fehler! Achtung, der Zug fährt ab …' : 'Alles verladen! Achtung, der Zug fährt ab …', 'gut');
        await warte(900);
        await abfahrt(zug);
        fertig({ fehler: fehlerGesamt });
      } else if (fehler.get(idx)) {
        emil(emilEl, `${lob()} „${escape(wort.text)}“ ist ${WORTARTEN[wa].mit}.`, 'gut');
      }
      return;
    }

    const n = (fehler.get(idx) || 0) + 1;
    fehler.set(idx, n);
    fehlerGesamt++;
    klang.hmm();
    gewaehlt = null;
    k.classList.remove('gewaehlt', 'wackelt');
    void k.offsetWidth;
    k.classList.add('wackelt');
    if (n === 1) {
      emil(emilEl, `Hmm, ist „${escape(wort.text)}“ wirklich ${WORTARTEN[wa].mit}? Prüf mal: ${WORTARTEN[wa].probe}`, 'hmm');
    } else {
      const r = WORTARTEN[wort.wa];
      emil(emilEl, `Kleiner Tipp: „${escape(wort.text)}“ ist ${r.mit}. ${r.probe}`, 'hmm');
      zug.querySelector(`.wagen[data-wa="${wort.wa}"]`)?.classList.add('tipp');
    }
  }

  // Antippen
  root.querySelectorAll('.kiste:not(.beiladung)').forEach((k) => {
    k.addEventListener('click', () => {
      if (k.dataset.gezogen) { delete k.dataset.gezogen; return; }
      if (!vorbei) waehle(Number(k.dataset.idx));
    });
  });
  zug.querySelectorAll('.wagen').forEach((w) => {
    w.addEventListener('click', () => {
      if (gewaehlt === null) {
        emil(emilEl, `Das ist der Wagen für ${WORTARTEN[w.dataset.wa].name}. Tippe zuerst ein Wort auf dem Bahnsteig an.`);
        return;
      }
      lade(gewaehlt, w.dataset.wa);
    });
  });

  // Ziehen
  ziehbar(root, '.kiste:not(.beiladung)', (k, ziel) => {
    const wagen = ziel?.closest('.wagen[data-wa]');
    if (wagen) lade(Number(k.dataset.idx), wagen.dataset.wa, true);
  });
}

/** Eine Kopie der Kiste fliegt in den Wagen. */
function fliege(von, nach) {
  const a = von.getBoundingClientRect();
  const b = nach.getBoundingClientRect();
  const k = von.cloneNode(true);
  k.classList.add('fliegt');
  Object.assign(k.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(k);
  requestAnimationFrame(() => {
    k.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(0.4)`;
    k.style.opacity = '0.3';
  });
  setTimeout(() => k.remove(), 520);
}

/** Ziehen mit Finger oder Maus. `ablegen(element, zielElement)` */
export function ziehbar(root, selektor, ablegen) {
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(selektor);
    if (!el || el.classList.contains('verladen')) return;
    const start = { x: e.clientX, y: e.clientY };
    let geist = null;

    const bewegen = (ev) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!geist && Math.hypot(dx, dy) > 10) {
        const r = el.getBoundingClientRect();
        geist = el.cloneNode(true);
        geist.classList.add('geist');
        Object.assign(geist.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
        document.body.append(geist);
        el.classList.add('wird-gezogen');
      }
      if (geist) {
        geist.style.transform = `translate(${dx}px, ${dy}px) rotate(-3deg)`;
        document.querySelectorAll('.wagen.drueber').forEach((w) => w.classList.remove('drueber'));
        document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.wagen')?.classList.add('drueber');
      }
    };
    const ende = (ev) => {
      window.removeEventListener('pointermove', bewegen);
      window.removeEventListener('pointerup', ende);
      window.removeEventListener('pointercancel', ende);
      document.querySelectorAll('.wagen.drueber').forEach((w) => w.classList.remove('drueber'));
      if (!geist) return;
      geist.remove();
      el.classList.remove('wird-gezogen');
      el.dataset.gezogen = '1';
      setTimeout(() => delete el.dataset.gezogen, 50);
      ablegen(el, ev.type === 'pointerup' ? document.elementFromPoint(ev.clientX, ev.clientY) : null);
    };
    window.addEventListener('pointermove', bewegen);
    window.addEventListener('pointerup', ende);
    window.addEventListener('pointercancel', ende);
  });
}
