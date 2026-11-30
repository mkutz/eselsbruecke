// Gleis 2 – Rangierbahnhof: Satzglieder finden mit Umstellprobe und Frageprobe.

import { escape, klang, vorlesen, warte } from '../assets/js/app.js';
import {
  SATZGLIEDER, frageprobe, pruefeTeile, teileAusKupplungen, umstellungen, wortform,
} from './logik.js';
import { LOK, abfahrt, anzeigetafel, einpassen, emil, lob, rangiere } from './zug.js';

const HINWEIS = {
  'zu-kurz': 'Die orange markierten Wagen gehören zusammen – getrennt klingt der umgestellte Satz schief. Koppel sie aneinander!',
  'zu-lang': 'In einem orange markierten Wagen stecken zwei Satzglieder. Man kann sie einzeln umstellen – trenn sie!',
  'prädikat': 'Das Prädikat (das gebeugte Verb) ist immer ein eigener Wagen. Es bleibt beim Umstellen an zweiter Stelle.',
};

export function spieleSatzglieder(root, { satz, stufe, fertig }) {
  const n = satz.woerter.length;
  const gekoppelt = Array(n - 1).fill(false);
  let phase = 'koppeln';
  let fehlerGesamt = 0;
  let probleme = [];
  let tafelText = '';

  root.innerHTML = `
    <div class="emil-zeile" id="emil"></div>
    <div class="tafel-zeile">
      <div class="tafel" id="tafel" aria-live="polite"></div>
      <button class="knopf klein vorlesen" id="vorlesen" aria-label="Vorlesen">🔊</button>
    </div>
    <section class="zug-bereich">
      <div class="zug rangier-zug" id="zug"></div>
      <div class="gleis"></div>
    </section>
    <div class="steuerung" id="steuerung"></div>`;

  const emilEl = root.querySelector('#emil');
  const zug = root.querySelector('#zug');
  const tafel = root.querySelector('#tafel');
  const steuerung = root.querySelector('#steuerung');

  const zeigeTafel = (opts) => { tafelText = opts.sprechen ?? opts.text; anzeigetafel(tafel, opts); };
  root.querySelector('#vorlesen').addEventListener('click', () => vorlesen.sprich(tafelText, { immer: true }));

  // ---------- Phase 1: Koppeln ----------

  function zeichneKoppeln() {
    const teile = teileAusKupplungen(n, gekoppelt);
    zug.innerHTML = teile.map((t, ti) => {
      const woerter = t.map((i, j) => {
        const w = satz.woerter[i];
        const trenner = j < t.length - 1
          ? `<button class="trenner" data-k="${i}" aria-label="Wagen hier trennen"><span>✂︎</span></button>` : '';
        return `<span class="wort" data-idx="${i}">${escape(wortform(w, i === 0))}</span>${trenner}`;
      }).join('');
      const kupplung = ti < teile.length - 1
        ? `<button class="kupplung" data-k="${t.at(-1)}" aria-label="Wagen koppeln"><span></span></button>` : '';
      const markiert = probleme[ti] ? 'hakt' : '';
      return `<div class="wagen rangier ${markiert}" data-key="${t[0]}">${woerter}</div>${kupplung}`;
    }).join('') + `<div class="lok-halter">${LOK}</div>`;
    einpassen(zug);
  }

  function zeigeKoppelSteuerung() {
    steuerung.innerHTML = `
      <button class="knopf" id="trennen">Alle trennen</button>
      <button class="knopf haupt" id="umstellen">🔀 Umstellprobe</button>`;
    steuerung.querySelector('#umstellen').addEventListener('click', umstellprobe);
    steuerung.querySelector('#trennen').addEventListener('click', () => {
      gekoppelt.fill(false);
      probleme = [];
      zeichneKoppeln();
    });
  }

  zug.addEventListener('click', (e) => {
    if (phase !== 'koppeln') return;
    const knopf = e.target.closest('.kupplung, .trenner');
    if (!knopf) return;
    const k = Number(knopf.dataset.k);
    gekoppelt[k] = !gekoppelt[k];
    probleme = [];
    klang.tipp();
    zeichneKoppeln();
  });

  async function umstellprobe() {
    if (phase !== 'koppeln') return;
    phase = 'probe';
    steuerung.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    probleme = [];
    zeichneKoppeln();
    // Während des Rangierens gibt es keine Kupplungs-Knöpfe; der Abstand bleibt gleich.
    zug.querySelectorAll('.kupplung').forEach((k) => k.remove());
    zug.classList.add('rangiert');

    const teile = teileAusKupplungen(n, gekoppelt);
    const pruefung = pruefeTeile(satz, teile);
    const proben = umstellungen(satz, teile);

    emil(emilEl, 'Jetzt wird rangiert! Hör genau hin: Klingt der Satz noch richtig?');
    zeigeTafel({ oben: 'So steht der Satz da:', text: satz.text });
    vorlesen.sprich(satz.text);
    await warte(1400);

    for (const probe of proben) {
      zeigeTafel({ oben: 'Wird umgestellt …', text: '' });
      await rangiere(zug, probe.ordnung.map((k) => String(teile[k][0])), {
        aendern: () => setzeSchreibung(probe.ordnung.map((k) => teile[k])),
      });
      zeigeTafel({ oben: 'Umgestellt:', text: probe.text, zeichen: probe.gueltig });
      vorlesen.sprich(probe.text);
      await warte(2400);
    }

    if (proben.length) {
      await rangiere(zug, teile.map((t) => String(t[0])), { aendern: () => setzeSchreibung(teile) });
    }

    if (pruefung.ok) {
      klang.richtig();
      zeigeTafel({ oben: 'Wieder zurück:', text: satz.text });
      emil(emilEl, `${lob()} Jeder Wagen lässt sich umstellen, ohne dass der Satz kaputtgeht. Das sind die Satzglieder!`, 'gut');
      await warte(2200);
      starteFragen();
      return;
    }

    fehlerGesamt++;
    klang.hmm();
    zeigeTafel({ oben: 'Wieder zurück:', text: satz.text });
    probleme = pruefung.probleme;
    zug.classList.remove('rangiert');
    zeichneKoppeln();
    const art = probleme.includes('prädikat') ? 'prädikat' : (probleme.find(Boolean));
    emil(emilEl, HINWEIS[art], 'hmm');
    phase = 'koppeln';
    zeigeKoppelSteuerung();
  }

  function setzeSchreibung(gruppen) {
    gruppen.flat().forEach((i, pos) => {
      const el = zug.querySelector(`.wort[data-idx="${i}"]`);
      if (el) el.textContent = wortform(satz.woerter[i], pos === 0);
    });
  }

  // ---------- Phase 2: Frageprobe ----------

  const bemalt = new Set();
  const fragFehler = new Map();
  let gewaehlt = 0;

  function starteFragen() {
    phase = 'fragen';
    zug.classList.remove('rangiert');
    zug.innerHTML = satz.glieder.map((g, gi) => `
      <button class="wagen rangier frage-wagen" data-glied="${gi}">
        <span class="woerter">${g.woerter.map((w) => escape(wortform(w, w.idx === 0))).join(' ')}</span>
        <span class="rollen-schild"></span>
      </button>`).join('') + `<div class="lok-halter">${LOK}</div>`;
    einpassen(zug);

    steuerung.innerHTML = `<div class="fragen">${stufe.rollen.map((r) => `
      <button class="knopf frage" data-rolle="${r}" style="--farbe:${SATZGLIEDER[r].farbe}">${SATZGLIEDER[r].frage}</button>`).join('')}</div>`;

    zug.querySelectorAll('.frage-wagen').forEach((w) => w.addEventListener('click', () => {
      const gi = Number(w.dataset.glied);
      if (bemalt.has(gi)) {
        emil(emilEl, `Dieser Wagen ist schon fertig: ${SATZGLIEDER[satz.glieder[gi].rolle].name}.`);
        return;
      }
      klang.tipp();
      waehle(gi);
    }));
    steuerung.querySelectorAll('.frage').forEach((b) => b.addEventListener('click', () => frage(b.dataset.rolle)));

    emil(emilEl, 'Jetzt bekommt jeder Wagen seine Farbe. Stell dem markierten Wagen eine Frage – passt die Antwort, weißt du, welches Satzglied es ist.');
    zeigeTafel({ oben: 'Frageprobe', text: satz.text });
    waehle(0);
  }

  function waehle(gi) {
    gewaehlt = gi;
    zug.querySelectorAll('.frage-wagen').forEach((w) => w.classList.toggle('gewaehlt', Number(w.dataset.glied) === gi));
    steuerung.querySelectorAll('.frage.tipp').forEach((b) => b.classList.remove('tipp'));
  }

  async function frage(rolle) {
    if (phase !== 'fragen' || gewaehlt === null) return;
    const gi = gewaehlt;
    const p = frageprobe(satz, gi, rolle);
    zeigeTafel({
      oben: 'Frageprobe',
      text: `${p.frage} → ${p.antwort}`,
      sprechen: `${p.frage} ${p.antwort}.`,
    });
    vorlesen.sprich(`${p.frage} … ${p.antwort}.`);

    if (!p.richtig) {
      fehlerGesamt++;
      const n = (fragFehler.get(gi) || 0) + 1;
      fragFehler.set(gi, n);
      klang.hmm();
      if (n >= 2) {
        const r = satz.glieder[gi].rolle;
        steuerung.querySelector(`.frage[data-rolle="${r}"]`)?.classList.add('tipp');
        emil(emilEl, `Passt „${escape(p.antwort)}“ als Antwort auf diese Frage? Probier mal die leuchtende Frage.`, 'hmm');
      } else {
        emil(emilEl, `Hmm – ist „${escape(p.antwort)}“ wirklich die Antwort auf diese Frage? Probier eine andere.`, 'hmm');
      }
      return;
    }

    klang.richtig();
    bemalt.add(gi);
    const info = SATZGLIEDER[rolle];
    const w = zug.querySelector(`.frage-wagen[data-glied="${gi}"]`);
    w.classList.add('bemalt');
    w.classList.remove('gewaehlt');
    w.style.setProperty('--farbe', info.farbe);
    if (info.text) w.style.setProperty('--schrift-farbe', info.text);
    w.querySelector('.rollen-schild').textContent = info.kurz || info.name;
    emil(emilEl, `${lob()} „${escape(p.antwort)}“ ist ${info.name.startsWith('adverbiale') ? 'eine' : 'das'} ${info.name}.`, 'gut');

    const offen = satz.glieder.map((_, i) => i).filter((i) => !bemalt.has(i));
    if (offen.length) {
      waehle(offen.find((i) => i > gi) ?? offen[0]);
      return;
    }

    phase = 'fertig';
    gewaehlt = null;
    steuerung.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    await warte(1400);
    emil(emilEl, 'Alle Wagen sind bemalt. Achtung am Gleis – Abfahrt!', 'gut');
    await warte(700);
    await abfahrt(zug);
    fertig({ fehler: fehlerGesamt });
  }

  const beiGroesse = () => { if (!zug.isConnected) { window.removeEventListener('resize', beiGroesse); return; } if (phase !== 'probe') einpassen(zug); };
  window.addEventListener('resize', beiGroesse);

  // Start
  emil(emilEl, 'Welche Wörter gehören zusammen? Tippe auf die Lücke zwischen zwei Wagen, um sie zu koppeln. Dann mach die Umstellprobe.');
  zeigeTafel({ oben: 'Gleis 2', text: satz.text });
  zeichneKoppeln();
  zeigeKoppelSteuerung();
}
