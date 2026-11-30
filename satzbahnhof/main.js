// Satzbahnhof: Startbildschirm, Laden der Sätze und Ablauf der Runden.

import {
  einstellungenAnwenden, escape, klang, offlineAktivieren, setzeEinstellung, spielstand, vorlesen,
} from '../assets/js/app.js';
import {
  SATZGLIED_STUFEN, WORTART_STUFEN, leseSatz, naechsterSatz, passtZurStufe,
} from './logik.js';
import { spieleWortarten } from './wortarten.js';
import { spieleSatzglieder } from './satzglieder.js';
import { DEKO, LOK } from './zug.js';

const INHALTE = '../inhalte/deutsch/';
const app = document.querySelector('#app');

offlineAktivieren('../');
einstellungenAnwenden();
document.addEventListener('pointerdown', () => klang.entsperren(), { once: true });

const stand = spielstand('satzbahnhof', { zuege: 0, statistik: {}, aus: [], stufe: { wortarten: 0, satzglieder: 0 } });
const zuletzt = [];
let sammlungen = [];

async function ladeInhalte() {
  const index = await fetch(`${INHALTE}index.json`).then((r) => r.json());
  return Promise.all(index.dateien.map(async (datei) => {
    const daten = await fetch(INHALTE + datei).then((r) => r.json());
    return {
      datei,
      titel: daten.titel,
      saetze: daten.saetze.map((s) => leseSatz(s, daten.titel)),
    };
  }));
}

function aktiveSaetze() {
  return sammlungen.filter((s) => !stand.daten.aus.includes(s.datei)).flatMap((s) => s.saetze);
}

// ---------- Startbildschirm ----------

function kopf(titel, zurueck) {
  const ton = klang.an ? '🔔' : '🔕';
  return `
    <header class="kopf">
      ${zurueck}
      <h1>${titel}</h1>
      <button class="knopf klein" id="ton" aria-label="Ton an oder aus">${ton}</button>
    </header>`;
}

function verbindeTon() {
  app.querySelector('#ton')?.addEventListener('click', (e) => {
    setzeEinstellung('ton', !klang.an);
    setzeEinstellung('vorlesen', klang.an);
    e.currentTarget.textContent = klang.an ? '🔔' : '🔕';
    if (!klang.an) vorlesen.stopp();
  });
}

function zeigeStart() {
  document.body.dataset.ansicht = 'start';
  const d = stand.daten;
  const deko = Array.from({ length: d.zuege }, (_, i) => DEKO[i % DEKO.length]);

  app.innerHTML = `
    ${kopf('Satzbahnhof', '<a class="knopf klein" href="../">← Insel</a>')}
    <div class="start">
      <section class="bahnhofsgebaeude">
        <div class="schild-gross">Satzbahnhof</div>
        <div class="bahnsteig-deko" aria-label="Dein Bahnhof">
          ${deko.length ? deko.map((e) => `<span>${e}</span>`).join('') : '<em>Noch ganz leer – mit jedem Zug wird dein Bahnhof gemütlicher.</em>'}
        </div>
        <div class="zaehler">${d.zuege === 1 ? 'Ein Zug ist' : `${d.zuege} Züge sind`} schon abgefahren.</div>
      </section>

      <section class="gleise">
        <article class="gleis-karte">
          <div class="gleis-nr">Gleis 1</div>
          <h2>Verladestation</h2>
          <p>Wortarten: Jedes Wort kommt in den passenden Wagen.</p>
          <div class="stufen" data-spiel="wortarten">
            ${WORTART_STUFEN.map((s, i) => `<button class="knopf stufe ${d.stufe.wortarten === i ? 'an' : ''}" data-stufe="${i}"><strong>${s.name}</strong><small>${s.beschreibung}</small></button>`).join('')}
          </div>
          <button class="knopf haupt los" data-spiel="wortarten">Losfahren</button>
        </article>
        <article class="gleis-karte">
          <div class="gleis-nr">Gleis 2</div>
          <h2>Rangierbahnhof</h2>
          <p>Satzglieder: Wagen koppeln, umstellen und befragen.</p>
          <div class="stufen" data-spiel="satzglieder">
            ${SATZGLIED_STUFEN.map((s, i) => `<button class="knopf stufe ${d.stufe.satzglieder === i ? 'an' : ''}" data-stufe="${i}"><strong>${s.name}</strong><small>${s.beschreibung}</small></button>`).join('')}
          </div>
          <button class="knopf haupt los" data-spiel="satzglieder">Losfahren</button>
        </article>
      </section>

      <details class="saetze-wahl">
        <summary>Welche Sätze fahren mit?</summary>
        ${sammlungen.map((s) => `
          <label><input type="checkbox" data-datei="${escape(s.datei)}" ${d.aus.includes(s.datei) ? '' : 'checked'}>
          ${escape(s.titel)} <small>(${s.saetze.length} Sätze)</small></label>`).join('')}
      </details>
    </div>`;

  verbindeTon();
  app.querySelectorAll('.stufen').forEach((gruppe) => {
    gruppe.addEventListener('click', (e) => {
      const b = e.target.closest('.stufe');
      if (!b) return;
      d.stufe[gruppe.dataset.spiel] = Number(b.dataset.stufe);
      stand.sichern();
      gruppe.querySelectorAll('.stufe').forEach((x) => x.classList.toggle('an', x === b));
    });
  });
  app.querySelectorAll('.los').forEach((b) => b.addEventListener('click', () => starteRunde(b.dataset.spiel)));
  app.querySelectorAll('.saetze-wahl input').forEach((cb) => cb.addEventListener('change', () => {
    const datei = cb.dataset.datei;
    d.aus = d.aus.filter((x) => x !== datei);
    if (!cb.checked) d.aus.push(datei);
    stand.sichern();
  }));
}

// ---------- Eine Runde ----------

function starteRunde(spiel) {
  const d = stand.daten;
  const stufen = spiel === 'wortarten' ? WORTART_STUFEN : SATZGLIED_STUFEN;
  const stufe = stufen[d.stufe[spiel]] || stufen[0];
  const kandidaten = aktiveSaetze().filter((s) => passtZurStufe(s, spiel, stufe));

  if (!kandidaten.length) {
    zeigeKarte('🧐', 'Keine passenden Sätze', 'Für diese Stufe sind gerade keine Sätze ausgewählt. Schau unter „Welche Sätze fahren mit?“.', [['Zurück', zeigeStart]]);
    return;
  }

  const statistikSchluessel = (s) => `${spiel}:${s.id}`;
  const statistik = Object.fromEntries(kandidaten.map((s) => [s.id, d.statistik[statistikSchluessel(s)]]).filter(([, v]) => v));
  const satz = naechsterSatz(kandidaten, statistik, zuletzt);
  zuletzt.push(satz.id);
  if (zuletzt.length > Math.min(5, kandidaten.length - 1)) zuletzt.shift();

  document.body.dataset.ansicht = spiel;
  const titel = spiel === 'wortarten' ? 'Gleis 1 · Verladestation' : 'Gleis 2 · Rangierbahnhof';
  app.innerHTML = `${kopf(titel, '<button class="knopf klein" id="zurueck">← Bahnhof</button>')}<main class="spielfeld" id="feld"></main>`;
  verbindeTon();
  app.querySelector('#zurueck').addEventListener('click', () => { vorlesen.stopp(); zeigeStart(); });

  const fertig = ({ fehler }) => {
    const schluessel = statistikSchluessel(satz);
    const st = d.statistik[schluessel] || { gut: 0, fehler: 0 };
    if (fehler === 0) st.gut++;
    st.fehler += fehler;
    d.statistik[schluessel] = st;
    d.zuege++;
    stand.sichern();
    klang.fanfare();
    const neu = DEKO[(d.zuege - 1) % DEKO.length];
    zeigeKarte(neu, 'Der Zug ist unterwegs!', 'Dein Bahnhof bekommt etwas Neues dazu.', [
      ['Zum Bahnhof', zeigeStart],
      ['Nächster Zug', () => starteRunde(spiel), true],
    ]);
  };

  const feld = app.querySelector('#feld');
  if (spiel === 'wortarten') spieleWortarten(feld, { satz, stufe, fertig });
  else spieleSatzglieder(feld, { satz, stufe, fertig });
}

function zeigeKarte(symbol, titel, text, knoepfe) {
  const el = document.createElement('div');
  el.className = 'ueberlagerung';
  el.innerHTML = `
    <div class="karte" role="dialog" aria-modal="true" aria-label="${escape(titel)}">
      <div class="gross">${symbol}</div>
      <h2>${escape(titel)}</h2>
      <p>${escape(text)}</p>
      <div class="knoepfe">${knoepfe.map(([t, , haupt], i) => `<button class="knopf ${haupt ? 'haupt' : ''}" data-i="${i}">${t}</button>`).join('')}</div>
    </div>`;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    el.remove();
    knoepfe[Number(b.dataset.i)][1]();
  });
  document.body.append(el);
  el.querySelector('.knopf.haupt, .knopf')?.focus();
}

// ---------- Los geht's ----------

app.innerHTML = `<div class="laden">${LOK}<p>Der Zug wird bereitgestellt …</p></div>`;
try {
  sammlungen = await ladeInhalte();
  zeigeStart();
} catch (fehler) {
  console.error(fehler);
  app.innerHTML = '<div class="laden"><p>Die Sätze konnten nicht geladen werden. Bist du online?</p><a class="knopf" href="../">← Zur Insel</a></div>';
}
