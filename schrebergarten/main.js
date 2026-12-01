// Schrebergarten: Startbildschirm und die drei Gartenplätze.

import {
  einstellungenAnwenden, emil, escape, klang, offlineAktivieren, setzeEinstellung, spielstand, tonVorbereiten, vorlesen, warte, zeigeKarte,
} from '../assets/js/app.js';
import {
  GROESSEN, GROESSEN_IDS, PLAETZE, aufgabe, kleinsteOffen, mengeText, potenz, pruefe, tafelEinheit, tafelSpalten,
  tafelZiffern, umrechnungszahl, wertText,
} from './logik.js';

const app = document.querySelector('#app');
offlineAktivieren('../');
einstellungenAnwenden();
tonVorbereiten();

const stand = spielstand('schrebergarten', {
  ernte: 0, runden: 0, groessen: [...GROESSEN_IDS], stufe: { kaefer: 0, beete: 0, waage: 0 },
});
const PFLANZEN = ['🌷', '🥕', '🌻', '🥬', '🍓', '🌽', '🍅', '🫑', '🌼', '🥔', '🫛', '🎃', '🌹', '🍐', '🍎', '🐝', '🦋', '🐞', '🪴', '🌳'];
const LOB = ['Prima!', 'Genau.', 'Richtig!', 'Schön!', 'Stimmt.', 'Klasse!'];
const lob = () => LOB[Math.floor(Math.random() * LOB.length)];
const SYMBOL = { kaefer: '🐞', beete: '📐', waage: '⚖️' };

// ---------- Einheiten vorlesen ----------

const NAMEN = {
  km: 'Kilometer', m: 'Meter', dm: 'Dezimeter', cm: 'Zentimeter', mm: 'Millimeter',
  'km²': 'Quadratkilometer', ha: 'Hektar', a: 'Ar', 'm²': 'Quadratmeter', 'dm²': 'Quadratdezimeter', 'cm²': 'Quadratzentimeter', 'mm²': 'Quadratmillimeter',
  'm³': 'Kubikmeter', 'dm³': 'Kubikdezimeter', 'cm³': 'Kubikzentimeter', 'mm³': 'Kubikmillimeter', l: 'Liter', ml: 'Milliliter',
  t: ['Tonne', 'Tonnen'], kg: 'Kilogramm', g: 'Gramm', mg: 'Milligramm',
  d: ['Tag', 'Tage'], h: ['Stunde', 'Stunden'], min: ['Minute', 'Minuten'], s: ['Sekunde', 'Sekunden'],
};
function einheitName(e, zahl = '2') {
  const n = NAMEN[e] || e;
  return Array.isArray(n) ? n[zahl === '1' ? 0 : 1] : n;
}
const sprichMenge = (teile) => teile.map(([z, e]) => `${z} ${einheitName(e, z)}`).join(' ');

// ---------- Darstellung ----------

const einheitHTML = (e) => `<span class="einheit">${escape(e)}</span>`;
const mengeHTML = (teile) => teile.map(([z, e]) => `<span class="menge"><b>${escape(z)}</b>&nbsp;${einheitHTML(e)}</span>`).join(' ');
const ausdruck = (teile) => teile.map(([z, e]) => `${z} ${e}`).join(' ');

/** n in einer Einheit als Text (Zeit: ganze Zahl oder Kommazahl). */
function inEinheit(gid, n, e) {
  if (GROESSEN[gid].zeit) return wertText((n * 100) / potenz(gid, e), 2);
  return wertText(n, potenz(gid, e));
}

function kopf(titel, zurueck) {
  return `
    <header class="kopf">
      ${zurueck}
      <h1>${titel}</h1>
      <button class="knopf klein" id="ton" aria-label="Ton an oder aus">${klang.an ? '🔔' : '🔕'}</button>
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

// ---------- Startbildschirm ----------

function zeigeStart() {
  document.body.dataset.ansicht = 'start';
  tastenZiel = null;
  const d = stand.daten;
  const beet = Array.from({ length: Math.max(12, d.runden + (4 - (d.runden % 4)) % 4) }, (_, i) => (i < d.runden ? PFLANZEN[i % PFLANZEN.length] : ''));

  app.innerHTML = `
    ${kopf('Schrebergarten', '<a class="knopf klein" href="../">← Insel</a>')}
    <div class="start">
      <section class="gartenhaus">
        <div class="schild-gross">Schrebergarten</div>
        <div class="mein-beet" aria-label="Dein Beet">
          ${beet.map((p, i) => `<span class="${p ? 'wachsen' : 'erde'}" style="animation-delay:${Math.min(i, 20) * 0.04}s">${p}</span>`).join('')}
        </div>
        <p class="zaehler">${d.runden ? `${d.runden === 1 ? 'Eine Pflanze wächst' : `${d.runden} Pflanzen wachsen`} in deinem Beet.` : 'Nach jeder Runde wächst eine neue Pflanze in deinem Beet.'}</p>
      </section>
      <section class="groessen-wahl">
        <h2>Was übst du?</h2>
        <p>Gilt für den Kommakäfer und die Erntewaage.</p>
        <div class="chips">
          ${GROESSEN_IDS.map((id) => `<button class="knopf klein chip ${d.groessen.includes(id) ? 'an' : ''}" data-g="${id}" aria-pressed="${d.groessen.includes(id)}">${GROESSEN[id].symbol} ${GROESSEN[id].name}</button>`).join('')}
        </div>
      </section>
      <section class="plaetze">
        ${Object.entries(PLAETZE).map(([id, p]) => `
          <article class="platz-karte">
            <div class="platz-nr">${SYMBOL[id]} ${p.titel}</div>
            <p>${p.text}</p>
            <div class="stufen" data-platz="${id}">
              ${p.stufen.map((s, j) => `<button class="knopf stufe ${d.stufe[id] === j ? 'an' : ''}" data-stufe="${j}"><strong>${s.name}</strong><small>${s.beschreibung}</small></button>`).join('')}
            </div>
            <button class="knopf haupt los" data-platz="${id}">Los geht's</button>
          </article>`).join('')}
      </section>
    </div>`;

  verbindeTon();
  app.querySelector('.chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    const id = b.dataset.g;
    const an = d.groessen.includes(id);
    if (an && d.groessen.length === 1) { klang.hmm(); return; }
    d.groessen = an ? d.groessen.filter((x) => x !== id) : GROESSEN_IDS.filter((x) => x === id || d.groessen.includes(x));
    stand.sichern();
    b.classList.toggle('an', !an);
    b.setAttribute('aria-pressed', String(!an));
    klang.tipp();
  });
  app.querySelectorAll('.stufen').forEach((gruppe) => gruppe.addEventListener('click', (e) => {
    const b = e.target.closest('.stufe');
    if (!b) return;
    d.stufe[gruppe.dataset.platz] = Number(b.dataset.stufe);
    stand.sichern();
    gruppe.querySelectorAll('.stufe').forEach((x) => x.classList.toggle('an', x === b));
  }));
  app.querySelectorAll('.los').forEach((b) => b.addEventListener('click', () => starteRunde(b.dataset.platz)));
}

// ---------- Eine Runde ----------

async function starteRunde(platz) {
  const d = stand.daten;
  const info = PLAETZE[platz];
  const stufe = d.stufe[platz] || 0;
  document.body.dataset.ansicht = 'spiel';
  app.innerHTML = `
    ${kopf(info.titel, '<button class="knopf klein" id="zurueck">← Garten</button>')}
    <main class="spielfeld">
      <div class="emil-zeile" id="emil"></div>
      <div class="aufgabe-zeile">
        <div class="aufgabe" id="aufgabe" aria-live="polite"></div>
        <button class="knopf klein" id="vorlesen" aria-label="Vorlesen">🔊</button>
      </div>
      <section class="buehne" id="buehne"></section>
      <div class="steuerung" id="steuerung"></div>
      <div class="fortschritt" id="fortschritt" aria-label="Fortschritt"></div>
    </main>`;
  verbindeTon();

  const ctx = {
    platz,
    weg: false,
    buehne: app.querySelector('#buehne'),
    steuerung: app.querySelector('#steuerung'),
    sprechen: '',
    sag(text, stimmung = '') { emil(app.querySelector('#emil'), text, stimmung); },
    aufgabe(html, sprechen) {
      app.querySelector('#aufgabe').innerHTML = html;
      this.sprechen = sprechen;
      vorlesen.sprich(sprechen);
    },
  };
  app.querySelector('#zurueck').addEventListener('click', () => { ctx.weg = true; vorlesen.stopp(); zeigeStart(); });
  app.querySelector('#vorlesen').addEventListener('click', () => vorlesen.sprich(ctx.sprechen, { immer: true }));

  const fortschritt = app.querySelector('#fortschritt');
  let fehler = 0;
  let vorher = null;
  for (let i = 0; i < info.runde; i++) {
    fortschritt.innerHTML = Array.from({ length: info.runde }, (_, j) => `<span class="${j < i ? 'voll' : ''}">${j < i ? '🌱' : '·'}</span>`).join('');
    ctx.erste = i === 0;
    let a;
    // Nicht zweimal hintereinander dieselbe Aufgabe
    do a = aufgabe(platz, stufe, d.groessen); while (vorher && JSON.stringify(a) === vorher);
    vorher = JSON.stringify(a);
    fehler += await SPIELE[a.art](ctx, a);
    if (ctx.weg) return;
  }

  tastenZiel = null;
  d.runden++;
  d.ernte += info.runde;
  stand.sichern();
  klang.fanfare();
  const neu = PFLANZEN[(d.runden - 1) % PFLANZEN.length];
  zeigeKarte(neu, 'Etwas Neues wächst!', fehler === 0 ? 'Alles auf Anhieb – in deinem Beet wächst etwas Neues.' : 'In deinem Beet wächst etwas Neues.', [
    ['Zum Garten', zeigeStart],
    ['Noch eine Runde', () => starteRunde(platz), true],
  ]);
}

// ---------- Zahlenfeld (statt iPad-Tastatur) ----------

let tastenZiel = null;
document.addEventListener('keydown', (e) => {
  if (!tastenZiel || e.metaKey || e.ctrlKey || e.altKey) return;
  const taste = { Backspace: '⌫', Enter: 'ok', '.': ',' }[e.key] || e.key;
  if (/^[0-9,]$/.test(taste) || taste === '⌫' || taste === 'ok') {
    e.preventDefault();
    tastenZiel(taste);
  }
});

/**
 * Zeigt das Zahlenfeld. Die Eingabe erscheint in `#luecke`.
 * beiPruefen(text) liefert true, wenn die Runde weitergeht (dann wird das Feld gesperrt).
 */
function zahlenfeld(ctx, beiPruefen) {
  let eingabe = '';
  let gesperrt = false;
  ctx.steuerung.innerHTML = `
    <div class="zahlenfeld">
      ${['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫'].map((t) => `<button class="knopf taste ${t === '⌫' ? 'loeschen' : ''}" data-t="${t}" aria-label="${t === '⌫' ? 'Löschen' : t}">${t}</button>`).join('')}
      <button class="knopf haupt pruefen" data-t="ok">Prüfen ✓</button>
    </div>`;
  const zeige = () => {
    const l = app.querySelector('#luecke');
    if (l) {
      l.textContent = eingabe || ' ';
      l.classList.toggle('leer', !eingabe);
    }
  };
  const druecke = async (t) => {
    if (gesperrt || ctx.weg) return;
    if (t === '⌫') eingabe = eingabe.slice(0, -1);
    else if (t === ',') { if (!eingabe.includes(',') && eingabe.length < 9) eingabe = `${eingabe || '0'},`; }
    else if (t === 'ok') {
      if (!eingabe) { klang.hmm(); return; }
      gesperrt = true;
      const weiter = await beiPruefen(eingabe);
      if (!weiter) {
        gesperrt = false;
        eingabe = '';
        zeige();
      }
      return;
    } else if (eingabe.replace(',', '').length < 9) eingabe = eingabe === '0' ? t : eingabe + t;
    klang.tipp();
    zeige();
  };
  ctx.steuerung.querySelector('.zahlenfeld').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if (b) druecke(b.dataset.t);
  });
  tastenZiel = druecke;
  zeige();
  return {
    sperren() { gesperrt = true; ctx.steuerung.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
    setze(t) { eingabe = t; zeige(); },
  };
}

const luecke = '<span class="luecke leer" id="luecke">&nbsp;</span>';

// ---------- Platz 1: Kommakäfer ----------

/** Die Einheitentafel mit Ziffern und Käfer (Komma) hinter der Einheit `bei`. */
function tafelHTML(gid, n, bei, { ziel = null, neu = [] } = {}) {
  const spalten = tafelSpalten(gid);
  const ziffern = tafelZiffern(gid, n, tafelEinheit(gid, bei));
  const pk = potenz(gid, bei);
  const breite = ziffern.length;
  const stellenNamen = { 1: ['E'], 2: ['Z', 'E'], 3: ['H', 'Z', 'E'] };
  let kopfzeile = '';
  let namen = '';
  for (const s of spalten) {
    const klasse = [s.einheit === tafelEinheit(gid, bei) ? 'hier' : '', ziel && s.einheit === tafelEinheit(gid, ziel) ? 'ziel' : ''].join(' ');
    kopfzeile += `<div class="te ${klasse}" style="grid-column: span ${s.stellen}">${escape(s.einheit)}${s.auch.length ? `<small>${s.auch.map(escape).join(' ')}</small>` : ''}</div>`;
    namen += stellenNamen[s.stellen].map((x, i) => `<div class="sn ${i === s.stellen - 1 ? 'ende' : ''}">${x}</div>`).join('');
  }
  let zellen = '';
  let i = breite - 1;
  for (const s of spalten) {
    for (let j = 0; j < s.stellen; j++, i--) {
      const z = ziffern[breite - 1 - i];
      const klassen = ['z', j === s.stellen - 1 ? 'ende' : '', i === pk ? 'kaefer' : '', neu.includes(i) && z ? 'neu' : '', z ? '' : 'leer'].join(' ');
      zellen += `<div class="${klassen}">${z}</div>`;
    }
  }
  return `<div class="tafel" style="--stellen:${breite}">
    <div class="tafel-raster">${kopfzeile}${namen}${zellen}</div>
  </div>`;
}

/** Der Käfer krabbelt Spalte für Spalte von `von` nach `nach`; neue Nullen wachsen. */
async function kaeferLaeuft(ctx, a, von, nach) {
  const gid = a.gid;
  const spalten = tafelSpalten(gid).map((s) => s.einheit);
  let i = spalten.indexOf(tafelEinheit(gid, von));
  const ende = spalten.indexOf(tafelEinheit(gid, nach));
  const schritt = Math.sign(ende - i);
  let sichtbar = new Set(tafelZiffern(gid, a.n, spalten[i]).map((z, k, l) => (z ? l.length - 1 - k : -1)));
  while (i !== ende && !ctx.weg) {
    i += schritt;
    const ziffern = tafelZiffern(gid, a.n, spalten[i]);
    const neu = ziffern.map((z, k) => (z && !sichtbar.has(ziffern.length - 1 - k) ? ziffern.length - 1 - k : -1)).filter((x) => x >= 0);
    ctx.buehne.querySelector('.tafel-ort').innerHTML = tafelHTML(gid, a.n, i === ende ? nach : spalten[i], { ziel: nach, neu });
    sichtbar = new Set(ziffern.map((z, k) => (z ? ziffern.length - 1 - k : -1)));
    klang.tipp();
    await warte(420);
  }
  const text = ctx.buehne.querySelector('.tafel-text');
  if (text) text.innerHTML = `🐞 Jetzt sitzt der Käfer hinter <b>${escape(nach)}</b>.`;
}

/** Zeitbalken: Jeder Balken ist eine große Einheit, z. B. 1 h = 60 min. */
function zeitEinheiten(a) {
  const ordnung = ['d', 'h', 'min', 's'];
  const alle = [a.von, a.nach, ...a.links.map(([, e]) => e)];
  return [ordnung.find((e) => alle.includes(e)), [...ordnung].reverse().find((e) => alle.includes(e))];
}

function zeitHTML(a, { balken: mitBalken = true } = {}) {
  const [gross, klein] = zeitEinheiten(a);
  const g = potenz('zeit', gross);
  const k = potenz('zeit', klein);
  const voll = Math.floor(a.n / g);
  const rest = (a.n % g) / g;
  const teile = 4;
  const marke = (j) => `${((g / k) * j) / teile}`;
  const balken = (anteil) => `
    <div class="zeitbalken">
      <div class="fuellung" style="width:${anteil * 100}%"></div>
      ${Array.from({ length: teile - 1 }, (_, j) => `<span class="strich" style="left:${((j + 1) / teile) * 100}%"><small>${marke(j + 1)}</small></span>`).join('')}
    </div>`;
  const anzahl = Math.min(voll, 4);
  if (!mitBalken) {
    return `<div class="zeitbild nur-regel"><p class="zeit-regel">1 ${escape(gross)} = ${g / k} ${escape(klein)}</p></div>`;
  }
  return `<div class="zeitbild">
    <p class="zeit-regel">1 ${escape(gross)} = ${g / k} ${escape(klein)}${gross === 'h' && klein === 's' ? ' (= 60 min)' : ''}${gross === 'd' && klein === 'min' ? ' (= 24 h)' : ''}</p>
    ${Array.from({ length: anzahl }, () => balken(1)).join('')}
    ${voll > 4 ? `<p class="noch">… und noch ${voll - 4} volle Balken</p>` : ''}
    ${rest ? balken(rest) : ''}
  </div>`;
}

function kaeferHinweis(a, fehler) {
  const gid = a.gid;
  if (GROESSEN[gid].zeit) {
    if (fehler >= 2) return `Schau auf die Balken: Jeder volle Balken ist 1 ${zeitEinheiten(a)[0]}. Das Ergebnis ist <b>${escape(a.loesung)} ${escape(a.einheit)}</b> – tipp es ab.`;
    return 'Bei der Zeit ist die Umrechnungszahl nicht 10 oder 100 – schau auf die Balken.';
  }
  const ziel = a.einheit;
  const gross = potenz(gid, a.von) > potenz(gid, ziel) ? a.von : ziel;
  const klein = gross === a.von ? ziel : a.von;
  const f = gross === klein ? null : umrechnungszahl(gid, gross, klein);
  if (fehler >= 2) return `Schau, wo der Käfer jetzt sitzt: hinter ${escape(ziel)}. Lies die Zahl bis zum Käfer ab${a.rechts.length ? ` – aber nur die Ziffern in der ${escape(ziel)}-Spalte und rechts davon` : ''}.`;
  return f ? `Von ${escape(gross)} zu ${escape(klein)} ist die Umrechnungszahl ${f}. In der Tafel: Der Käfer muss hinter ${escape(ziel)} krabbeln.`
    : `Der Käfer muss hinter ${escape(ziel)} sitzen. Welche Ziffern stehen dann vor ihm?`;
}

function spieleKaefer(ctx, a) {
  return new Promise((fertig) => {
    const gid = a.gid;
    const zeit = GROESSEN[gid].zeit;
    let fehler = 0;
    ctx.aufgabe(
      `${mengeHTML(a.links)} <span class="gleich">=</span> ${a.rechts.length ? `${mengeHTML(a.rechts)} ` : ''}${luecke}&nbsp;${einheitHTML(a.einheit)}`,
      `${sprichMenge(a.links)} sind ${a.rechts.length ? `${sprichMenge(a.rechts)} und ` : ''}wie viel ${einheitName(a.einheit)}?`,
    );
    ctx.buehne.innerHTML = zeit
      ? `<div class="zeit-ort">${zeitHTML(a, { balken: false })}</div>`
      : `<div class="tafel-ort">${tafelHTML(gid, a.n, a.von, { ziel: a.einheit })}</div>
         <p class="tafel-text">🐞 Der Käfer ist das Komma. Er sitzt hinter <b>${escape(a.von)}</b> – wohin muss er für <b>${escape(a.einheit)}</b>?</p>`;
    if (ctx.erste) {
      ctx.sag(zeit
        ? 'Bei der Zeit gibt es keine Kommatafel – eine Stunde hat 60 Minuten, nicht 100.'
        : 'In der Einheitentafel steht die Zahl. Überleg, wohin der Käfer krabbeln muss, und tipp die neue Zahl ein.');
    }

    const feld = zahlenfeld(ctx, async (text) => {
      const r = pruefe(a, text);
      if (r.ergebnis === 'richtig') {
        feld.sperren();
        klang.richtig();
        ctx.sag(`${lob()} ${escape(ausdruck(a.links))} = ${escape(ausdruck(a.rechts))}${a.rechts.length ? ' ' : ''}<b>${escape(a.loesung)} ${escape(a.einheit)}</b>`, 'gut');
        if (zeit) ctx.buehne.querySelector('.zeit-ort').innerHTML = zeitHTML(a);
        else await kaeferLaeuft(ctx, a, a.von, a.einheit);
        app.querySelector('#luecke')?.classList.add('richtig');
        await warte(zeit ? 2400 : 1800);
        fertig(fehler);
        return true;
      }
      fehler++;
      klang.hmm();
      app.querySelector('#luecke')?.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 });
      if (r.ergebnis === 'falle') ctx.sag(escape(r.text), 'hmm');
      else if (r.ergebnis === 'komma') ctx.sag(`Die Ziffern stimmen – nur das Komma sitzt falsch. ${kaeferHinweis(a, 1)}`, 'hmm');
      else ctx.sag(kaeferHinweis(a, fehler), 'hmm');
      if (zeit) ctx.buehne.querySelector('.zeit-ort').innerHTML = zeitHTML(a);
      else if (fehler === 2) await kaeferLaeuft(ctx, a, a.von, a.einheit);
      return false;
    });
  });
}

// ---------- Platz 2: Beete vermessen ----------

function beetSVG(a, { gegeben = null } = {}) {
  const B = 560;
  const H = 260;
  const verh = a.a.n / a.b.n;
  let w = B;
  let h = B / verh;
  if (h > H) { h = H; w = H * verh; }
  w = Math.max(w, 30);
  h = Math.max(h, 22);
  const x0 = 60 + (B - w) / 2;
  const y0 = 40 + (H - h) / 2;
  let gitter = '';
  if (a.gitter) {
    for (let i = 1; i < a.gitter.x; i++) gitter += `<line x1="${x0 + (w * i) / a.gitter.x}" y1="${y0}" x2="${x0 + (w * i) / a.gitter.x}" y2="${y0 + h}"/>`;
    for (let j = 1; j < a.gitter.y; j++) gitter += `<line x1="${x0}" y1="${y0 + (h * j) / a.gitter.y}" x2="${x0 + w}" y2="${y0 + (h * j) / a.gitter.y}"/>`;
  }
  const bText = a.frage.startsWith('seite') ? '?' : `${a.b.text} ${a.b.e}`;
  return `<svg class="beet-svg" viewBox="0 0 680 340" role="img" aria-label="Beet ${a.a.text} ${a.a.e} mal ${a.frage.startsWith('seite') ? 'unbekannt' : `${a.b.text} ${a.b.e}`}">
    <rect class="erde" x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4"/>
    <g class="pflanzen"></g>
    <g class="gitter">${gitter}</g>
    <rect class="zaun" x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" pathLength="100"/>
    <text class="mass" x="${x0 + w / 2}" y="${y0 - 12}" text-anchor="middle">${escape(`${a.a.text} ${a.a.e}`)}</text>
    <text class="mass ${bText === '?' ? 'frage' : ''}" x="${x0 + w + 12}" y="${y0 + h / 2}" dominant-baseline="middle">${escape(bText)}</text>
    ${gegeben ? `<text class="gegeben" x="${x0 + w / 2}" y="${y0 + h / 2}" text-anchor="middle" dominant-baseline="middle">${escape(gegeben)}</text>` : ''}
  </svg>`;
}

/** Pflanzen Reihe für Reihe setzen (bei Kästchen) oder das Beet einfärben. */
async function bepflanzen(ctx, a) {
  const svg = ctx.buehne.querySelector('svg');
  const erde = svg.querySelector('.erde');
  const x0 = Number(erde.getAttribute('x'));
  const y0 = Number(erde.getAttribute('y'));
  const w = Number(erde.getAttribute('width'));
  const h = Number(erde.getAttribute('height'));
  const g = svg.querySelector('.pflanzen');
  if (!a.gitter) {
    erde.classList.add('gruen');
    await warte(700);
    return;
  }
  const { x, y } = a.gitter;
  const gw = w / x;
  const gh = h / y;
  const groesse = Math.min(gw, gh) * 0.7;
  const pause = Math.max(25, Math.min(90, 1800 / (x * y)));
  for (let j = 0; j < y && !ctx.weg; j++) {
    for (let i = 0; i < x; i++) {
      g.insertAdjacentHTML('beforeend', `<text class="pflanze" x="${x0 + gw * (i + 0.5)}" y="${y0 + gh * (j + 0.5)}" font-size="${groesse}" text-anchor="middle" dominant-baseline="central">🌱</text>`);
      await warte(pause);
    }
    klang.tipp();
  }
}

async function zaunZiehen(ctx) {
  const zaun = ctx.buehne.querySelector('.zaun');
  zaun.classList.add('ziehen');
  await warte(1300);
}

function beetRechnung(a) {
  const e = a.einheit;
  const laenge = e.endsWith('²') ? e.slice(0, -1) : (e === 'a' ? 'm' : e);
  const s = (x) => `${wertText(x.n, potenz('laenge', laenge))} ${laenge}`;
  const umgerechnet = [a.a, a.b].filter((x) => x.e !== laenge).map((x) => `${x.text} ${x.e} = ${s(x)}`);
  const vorweg = umgerechnet.length ? `Erst umrechnen: ${umgerechnet.join(', ')}. ` : '';
  if (a.frage === 'flaeche') {
    if (a.gitter) return `${a.gitter.y} Reihen mit je ${a.gitter.x} Platten: ${a.gitter.y} · ${a.gitter.x} = <b>${a.loesung} ${escape(e)}</b>`;
    if (e === 'a') return `${s(a.a)} · ${s(a.b)} = ${wertText(a.a.n * a.b.n, 6)} m² = <b>${a.loesung} a</b> (1 a = 100 m²)`;
    return `${vorweg}${s(a.a)} · ${s(a.b)} = <b>${a.loesung} ${escape(e)}</b>`;
  }
  if (a.frage === 'umfang') return `${vorweg}${s(a.a)} + ${s(a.b)} + ${s(a.a)} + ${s(a.b)} = <b>${a.loesung} ${escape(e)}</b>`;
  if (a.frage === 'seiteAusFlaeche') return `${a.a.text} m · <b>${a.loesung} m</b> = ${a.gegeben.text} m²`;
  return `${a.a.text} m + <b>${a.loesung} m</b> + ${a.a.text} m + <b>${a.loesung} m</b> = ${a.gegeben.text} m`;
}

function beetHinweis(a, fehler) {
  const g = a.gitter;
  switch (a.frage) {
    case 'flaeche':
      if (a.einheit === 'a') return fehler >= 2 ? `Rechne erst in m²: ${a.a.text} m · ${a.b.text} m. Dann teil durch 100 – so viele Ar sind es.` : 'Erst die Fläche in m² ausrechnen, dann in Ar umrechnen: 1 a = 100 m².';
      if (g) return fehler >= 2 ? `Eine Reihe hat ${g.x} Platten, und es gibt ${g.y} Reihen. Rechne ${g.y} · ${g.x}.` : 'Wie viele Platten liegen in einer Reihe? Und wie viele Reihen gibt es?';
      if (a.gemischt) return 'Die Seiten haben verschiedene Einheiten. Rechne erst beide in dieselbe Einheit um – passend zur gefragten Fläche.';
      return 'Die Fläche ist Länge mal Breite.';
    case 'umfang':
      if (a.gemischt) return 'Rechne erst beide Seiten in dieselbe Einheit um. Dann einmal rundherum: vier Seiten.';
      return fehler >= 2 ? `Rundherum: ${a.a.text} + ${a.b.text} + ${a.a.text} + ${a.b.text}.` : 'Der Zaun geht einmal ganz um das Beet herum – über alle vier Seiten.';
    case 'seiteAusFlaeche':
      return `Welche Zahl mal ${a.a.text} ergibt ${a.gegeben.text}?`;
    default:
      return `Zieh die beiden bekannten Seiten (2 · ${a.a.text} m) vom Zaun ab. Der Rest gehört zu den zwei anderen Seiten.`;
  }
}

function spieleBeet(ctx, a) {
  return new Promise((fertig) => {
    let fehler = 0;
    const e = a.einheit;
    const fragen = {
      flaeche: [a.parzelle ? 'Wie groß ist die Parzelle in Ar?' : 'Wie groß ist das Beet?', a.parzelle ? 'Wie groß ist die Parzelle in Ar?' : `Wie groß ist das Beet in ${einheitName(e)}?`],
      umfang: ['Wie lang wird der Zaun rundherum?', `Wie lang wird der Zaun rundherum, in ${einheitName(e)}?`],
      seiteAusFlaeche: [`Das Beet ist ${a.gegeben?.text} m² groß. Wie lang ist die andere Seite?`, `Das Beet ist ${a.gegeben?.text} Quadratmeter groß. Eine Seite ist ${a.a.text} Meter lang. Wie lang ist die andere?`],
      seiteAusUmfang: [`Der Zaun ist ${a.gegeben?.text} m lang. Wie lang ist die andere Seite?`, `Der Zaun ist ${a.gegeben?.text} Meter lang. Eine Seite ist ${a.a.text} Meter lang. Wie lang ist die andere?`],
    }[a.frage];
    ctx.aufgabe(`<span class="frage-text">${escape(fragen[0])}</span> ${luecke}&nbsp;${einheitHTML(e)}`,
      a.frage.startsWith('seite') ? fragen[1] : `${a.a.text} ${einheitName(a.a.e, a.a.text)} mal ${a.b.text} ${einheitName(a.b.e, a.b.text)}. ${fragen[1]}`);
    const gegeben = a.frage === 'seiteAusFlaeche' ? `${a.gegeben.text} m²` : (a.frage === 'seiteAusUmfang' ? `Zaun: ${a.gegeben.text} m` : null);
    ctx.buehne.innerHTML = `<div class="garten-ort">${beetSVG(a, { gegeben })}</div>`;
    if (a.frage === 'seiteAusUmfang') ctx.buehne.querySelector('.zaun').classList.add('steht');
    if (ctx.erste) {
      ctx.sag(a.gitter ? 'Jede Platte im Beet ist 1 ' + escape(a.gitter.e) + '². Die Fläche sagt, wie viele Platten es sind – der Umfang, wie lang der Zaun rundherum ist.'
        : 'Fläche: Wie viel Platz ist im Beet? Umfang: Wie lang ist der Zaun rundherum? Achte auf die Einheiten!');
    }

    const feld = zahlenfeld(ctx, async (text) => {
      const r = pruefe(a, text);
      if (r.ergebnis === 'richtig') {
        feld.sperren();
        klang.richtig();
        ctx.sag(`${lob()} ${beetRechnung(a)}`, 'gut');
        app.querySelector('#luecke')?.classList.add('richtig');
        if (a.frage === 'umfang' || a.frage === 'seiteAusUmfang') await zaunZiehen(ctx);
        else await bepflanzen(ctx, a);
        await warte(2000);
        fertig(fehler);
        return true;
      }
      fehler++;
      klang.hmm();
      app.querySelector('#luecke')?.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 });
      ctx.sag(r.ergebnis === 'falle' ? escape(r.text) : beetHinweis(a, fehler), 'hmm');
      if (fehler >= 3) ctx.sag(`So geht's: ${beetRechnung(a)} – tipp das Ergebnis ab.`, 'hmm');
      return false;
    });
  });
}

// ---------- Platz 3: Erntewaage ----------

const KORB = { laenge: '🧵', flaeche: '🌿', volumen: '💧', masse: '🥔', zeit: '⏳' };
const FRAGE = {
  laenge: 'Was ist länger?', flaeche: 'Was ist größer?', volumen: 'Wo ist mehr drin?', masse: 'Was ist schwerer?', zeit: 'Was dauert länger?',
};

function waageHTML(a) {
  return `<div class="waage" data-kippt="nichts">
    <div class="balken">
      ${a.koerbe.map((k, i) => `
        <div class="arm ${i ? 'rechts' : 'links'}">
          <button class="schale" data-seite="${i ? 'rechts' : 'links'}" aria-label="${escape(mengeText(k.teile))}">
            <span class="korb">${KORB[a.gid]}</span>
            <span class="etikett">${mengeHTML(k.teile)}</span>
          </button>
        </div>`).join('')}
    </div>
    <div class="staender"></div>
  </div>`;
}

function vergleichText(a) {
  const e = a.einheit;
  const inE = (k) => `${inEinheit(a.gid, k.n, e)} ${e}`;
  const umgerechnet = a.koerbe.filter((k) => mengeText(k.teile) !== inE(k)).map((k) => `${escape(mengeText(k.teile))} = ${escape(inE(k))}`);
  const zeichen = a.loesung === 'gleich' ? '=' : (a.loesung === 'links' ? '>' : '<');
  const [l, r] = a.koerbe;
  return `${umgerechnet.join(', ')}. Also: <b>${escape(inE(l))} ${zeichen} ${escape(inE(r))}</b>`;
}

function spieleWaage(ctx, a) {
  return new Promise((fertig) => {
    ctx.aufgabe(`<span class="frage-text">${FRAGE[a.gid]}</span> ${mengeHTML(a.koerbe[0].teile)} <span class="oder">oder</span> ${mengeHTML(a.koerbe[1].teile)}`,
      `${FRAGE[a.gid]} ${sprichMenge(a.koerbe[0].teile)} oder ${sprichMenge(a.koerbe[1].teile)}?`);
    ctx.buehne.innerHTML = `<div class="waage-ort">${waageHTML(a)}</div>`;
    ctx.steuerung.innerHTML = '<div class="waage-knoepfe"><button class="knopf" data-seite="gleich">⚖️ Gleich viel</button></div>';
    tastenZiel = null;
    if (ctx.erste) ctx.sag('Tipp auf die Schale mit der größeren Menge. Vorsicht: Die größere Zahl ist nicht immer die größere Menge – schau auf die Einheit!');

    const waage = ctx.buehne.querySelector('.waage');
    let fertigGewaehlt = false;
    const waehle = async (seite) => {
      if (fertigGewaehlt || ctx.weg) return;
      fertigGewaehlt = true;
      app.querySelectorAll('.schale, .waage-knoepfe button').forEach((b) => { b.disabled = true; });
      klang.tipp();
      waage.dataset.kippt = a.loesung;
      await warte(700);
      const richtig = seite === a.loesung;
      if (richtig) {
        klang.richtig();
        ctx.sag(`${lob()} ${vergleichText(a)}`, 'gut');
      } else {
        klang.hmm();
        ctx.sag(`Die Waage sagt etwas anderes. Rechne beide in ${escape(a.einheit)} um: ${vergleichText(a)}`, 'hmm');
      }
      waage.querySelector(`[data-seite="${a.loesung}"]`)?.classList.add('richtig');
      await warte(richtig ? 2600 : 4200);
      fertig(richtig ? 0 : 1);
    };
    app.querySelectorAll('[data-seite]').forEach((b) => b.addEventListener('click', () => waehle(b.dataset.seite)));
  });
}

function spieleReihe(ctx, a) {
  return new Promise((fertig) => {
    const imRegal = new Set();
    let fehler = 0;
    let hier = 0;
    ctx.aufgabe(`<span class="frage-text">Stell die Kisten der Größe nach ins Regal – die kleinste zuerst!</span>`, 'Stell die Kisten der Größe nach ins Regal. Die kleinste zuerst!');
    ctx.buehne.innerHTML = `
      <div class="regal-ort">
        <div class="regal">${a.kisten.map((_, i) => `<div class="fach" data-platz="${i}"><span class="nr">${i + 1}.</span></div>`).join('')}</div>
        <div class="kisten">${a.kisten.map((k, i) => `
          <button class="kiste" data-i="${i}" aria-label="${escape(mengeText(k.teile))}">
            <span class="korb">${KORB[a.gid]}</span><span class="etikett">${mengeHTML(k.teile)}</span>
          </button>`).join('')}</div>
      </div>`;
    ctx.steuerung.innerHTML = '';
    tastenZiel = null;
    if (ctx.erste) ctx.sag(`Tipp auf die kleinste Kiste. Tipp: Denk dir alle in ${escape(a.einheit)}.`);

    ctx.buehne.querySelector('.kisten').addEventListener('click', async (e) => {
      const b = e.target.closest('.kiste');
      if (!b || b.disabled || ctx.weg) return;
      const i = Number(b.dataset.i);
      const soll = kleinsteOffen(a.kisten, imRegal);
      if (i !== soll) {
        fehler++;
        hier++;
        klang.hmm();
        b.animate([{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], { duration: 300 });
        const k = a.kisten[i];
        ctx.sag(`${escape(mengeText(k.teile))} sind ${escape(inEinheit(a.gid, k.n, a.einheit))} ${escape(a.einheit)} – ${hier >= 2 ? 'die leuchtende Kiste ist kleiner.' : `es gibt noch eine kleinere. Rechne die anderen auch in ${escape(a.einheit)} um.`}`, 'hmm');
        if (hier >= 2) ctx.buehne.querySelector(`.kiste[data-i="${soll}"]`)?.classList.add('tipp');
        return;
      }
      hier = 0;
      klang.richtig();
      const fach = ctx.buehne.querySelector(`.fach[data-platz="${imRegal.size}"]`);
      imRegal.add(i);
      b.disabled = true;
      b.classList.add('weg');
      const kiste = a.kisten[i];
      const inE = `${inEinheit(a.gid, kiste.n, a.einheit)} ${a.einheit}`;
      fach.insertAdjacentHTML('beforeend', `<span class="im-regal">${mengeHTML(kiste.teile)}${mengeText(kiste.teile) === inE ? '' : `<small>= ${escape(inE)}</small>`}</span>`);
      ctx.buehne.querySelectorAll('.tipp').forEach((x) => x.classList.remove('tipp'));
      if (imRegal.size < a.kisten.length) {
        ctx.sag(`${lob()} Und welche ist die nächste?`, 'gut');
        return;
      }
      ctx.sag(`${lob()} Alle Kisten stehen der Größe nach im Regal.`, 'gut');
      await warte(2600);
      fertig(fehler);
    });
  });
}

const SPIELE = { umrechnen: spieleKaefer, beet: spieleBeet, waage: spieleWaage, reihe: spieleReihe };

zeigeStart();
