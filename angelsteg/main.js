// Angelsteg: Startbildschirm und die vier Angelplätze.

import {
  einstellungenAnwenden, emil, klang, offlineAktivieren, setzeEinstellung, spielstand, tonVorbereiten, vorlesen, warte, zeigeKarte,
} from '../assets/js/app.js';
import {
  PLAETZE, aufgabe, dezimalText, gekuerzt, gleich, kgV, kleinsterOffen, nennerName, passtAufRaster, prozentText,
  pruefeWurf, pruefeSumme, sprechText, stellen, wert, zahl,
} from './logik.js';
import { Steg, zahlHTML } from './steg.js';

const app = document.querySelector('#app');
offlineAktivieren('../');
einstellungenAnwenden();
tonVorbereiten();

const stand = spielstand('angelsteg', { fang: 0, runden: 0, stufe: { zielwurf: 0, namen: 0, ordnen: 0, addieren: 0 } });
const FANG = ['🐠', '🦀', '🐡', '🦐', '🐢', '🐙', '🐸', '🦆', '🐚', '🦑', '🐌', '🦦', '🐬', '🦭', '🐳', '🪼', '🦞', '🐊', '🦩', '🐋'];
const LOB = ['Petri Heil!', 'Angebissen!', 'Gefangen!', 'Schön!', 'Genau.', 'Prima.'];
const lob = () => LOB[Math.floor(Math.random() * LOB.length)];
const ORANGE = '#e07a3f';
const BLAU = '#3f7fc4';

// ---------- Kopf ----------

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

const SYMBOL = { zielwurf: '🎯', namen: '🏷️', ordnen: '🏁', addieren: '🧵' };

function zeigeStart() {
  document.body.dataset.ansicht = 'start';
  const d = stand.daten;
  const eimer = Array.from({ length: d.runden }, (_, i) => FANG[i % FANG.length]);

  app.innerHTML = `
    ${kopf('Angelsteg', '<a class="knopf klein" href="../">← Insel</a>')}
    <div class="start">
      <section class="bootshaus">
        <div class="schild-gross">Angelsteg</div>
        <div class="eimer-inhalt" aria-label="Dein Eimer">
          ${eimer.length ? eimer.map((e) => `<span>${e}</span>`).join('') : '<em>Dein Eimer ist noch leer – nach jeder Runde kommt ein neuer Fang dazu.</em>'}
        </div>
        <div class="zaehler">${d.fang === 1 ? 'Ein Fisch' : `${d.fang} Fische`} gefangen.</div>
      </section>
      <section class="plaetze">
        ${Object.entries(PLAETZE).map(([id, p], i) => `
          <article class="platz-karte">
            <div class="platz-nr">${SYMBOL[id]} Platz ${i + 1}</div>
            <h2>${p.titel}</h2>
            <p>${p.text}</p>
            <div class="stufen" data-platz="${id}">
              ${p.stufen.map((s, j) => `<button class="knopf stufe ${d.stufe[id] === j ? 'an' : ''}" data-stufe="${j}"><strong>${s.name}</strong><small>${s.beschreibung}</small></button>`).join('')}
            </div>
            <button class="knopf haupt los" data-platz="${id}">Losangeln</button>
          </article>`).join('')}
      </section>
    </div>`;

  verbindeTon();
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
    ${kopf(info.titel, '<button class="knopf klein" id="zurueck">← Steg</button>')}
    <main class="spielfeld">
      <div class="emil-zeile" id="emil"></div>
      <div class="aufgabe-zeile">
        <div class="aufgabe" id="aufgabe" aria-live="polite"></div>
        <button class="knopf klein" id="vorlesen" aria-label="Vorlesen">🔊</button>
      </div>
      <section class="steg-bereich" id="steg"></section>
      <div class="steuerung" id="steuerung"></div>
      <div class="eimer-zeile" id="eimer" aria-label="Fortschritt"></div>
    </main>`;
  verbindeTon();

  const ctx = {
    platz,
    weg: false,
    steg: new Steg(app.querySelector('#steg')),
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

  const eimer = app.querySelector('#eimer');
  let fehler = 0;
  for (let i = 0; i < info.runde; i++) {
    eimer.innerHTML = `🪣 ${Array.from({ length: info.runde }, (_, j) => `<span class="${j < i ? 'voll' : ''}">${j < i ? '🐟' : '·'}</span>`).join('')}`;
    ctx.erste = i === 0;
    const a = aufgabe(platz, stufe);
    fehler += await SPIELE[a.art](ctx, a);
    if (ctx.weg) return;
  }

  d.runden++;
  d.fang += info.runde;
  stand.sichern();
  klang.fanfare();
  const neu = FANG[(d.runden - 1) % FANG.length];
  zeigeKarte(neu, 'Was für ein Fang!', fehler === 0 ? 'Alles auf Anhieb – in deinem Eimer ist etwas Neues.' : 'In deinem Eimer ist etwas Neues.', [
    ['Zum Steg', zeigeStart],
    ['Weiter angeln', () => starteRunde(platz), true],
  ]);
}

/** „3/4 = 0,75 = 75 %“ – alle Namen, die es gibt. */
function alleNamen(a) {
  const b = gekuerzt(a);
  const teile = [zahlHTML(zahl(b.z, b.n))];
  const dez = dezimalText(b);
  if (dez !== null) teile.push(`<span class="dez">${dez}</span>`, `<span class="dez">${prozentText(b)}</span>`);
  else teile.push(`<span class="dez">≈ ${(wert(b)).toFixed(2).replace('.', ',')}…</span>`);
  if (!gleich(a, b) || a.z !== b.z) teile.unshift(zahlHTML(a));
  return [...new Set(teile)].join(' = ');
}

function knopfLeiste(ctx, { mitWurf = true } = {}) {
  ctx.steuerung.innerHTML = `
    <div class="raster-wahl" hidden></div>
    <div class="wurf-knoepfe">
      <button class="knopf" data-schritt="-1" aria-label="Schwimmer nach links">◀</button>
      ${mitWurf ? '<button class="knopf haupt" id="werfen">🎣 Auswerfen</button>' : ''}
      <button class="knopf" data-schritt="1" aria-label="Schwimmer nach rechts">▶</button>
    </div>`;
  ctx.steuerung.querySelectorAll('[data-schritt]').forEach((b) => b.addEventListener('click', () => {
    if (ctx.steg.beweglich) { ctx.steg.schiebe(Number(b.dataset.schritt)); klang.tipp(); }
  }));
}

const sperren = (ctx, an) => {
  ctx.steuerung.querySelectorAll('button').forEach((b) => { b.disabled = an; });
  ctx.steg.beweglich = !an;
};

// ---------- Platz 1: Zielwurf ----------

function wurfHinweis(a, g, fehler) {
  const z = a.ziel;
  const anzahl = (z.z * g) / z.n;
  if (fehler >= 2) return `Siehst du den Schatten im Wasser? Dort schwimmt ${zahlHTML(z)}. Das sind ${anzahl} Planken.`;
  if (g > 24) {
    return `Jede große Planke ist ein Zehntel (0,1 oder 10 %), jeder kleine Strich ein Hundertstel. ${zahlHTML(z)} sind ${anzahl} Hundertstel.`;
  }
  if (z.form === 'bruch' && g === z.n) {
    return `Ein Ganzes hat ${g} Planken. ${zahlHTML(z)} heißt: ${z.z} davon${z.z > g ? ' – also über die 1 hinaus' : ''}. Zähl von der 0 aus.`;
  }
  if (z.form !== 'bruch' && g === 10) return `Jede Planke ist ein Zehntel, also 0,1 oder 10 %. Wie viele Planken sind ${zahlHTML(z)}?`;
  const tipp = z.form === 'bruch' ? `Erweitere oder kürze: ${zahlHTML(z)} = ${zahlHTML({ z: '?', n: g, form: 'bruch' })}`
    : `Schreib ${zahlHTML(z)} erst als Bruch: ${zahlHTML(zahl(gekuerzt(z).z, gekuerzt(z).n))}`;
  return `Hier ist jede Planke ein ${nennerName(g, 'ein')}. Wie viele ${nennerName(g)} sind ${zahlHTML(z)}? ${tipp}`;
}

function spieleWurf(ctx, a) {
  return new Promise((fertig) => {
    const { steg } = ctx;
    let fehler = 0;
    steg.leeren();
    steg.setzeMax(a.max);
    steg.raster(a.raster);
    steg.schwimmer(true);
    steg.schwimmerSetzen(0);
    ctx.aufgabe(`Fang den Fisch bei ${zahlHTML(a.ziel)}`, `Fang den Fisch bei ${sprechText(a.ziel)}.`);
    if (ctx.erste) ctx.sag('Zieh den Schwimmer über den Steg – oder nimm die Pfeile. Dann wirf aus! Die Planken helfen beim Zählen.');
    knopfLeiste(ctx);

    ctx.steuerung.querySelector('#werfen').addEventListener('click', async () => {
      sperren(ctx, true);
      klang.platsch();
      steg.platsch();
      await warte(650);
      if (ctx.weg) return;
      if (pruefeWurf(a, steg.k, steg.g)) {
        klang.richtig();
        await steg.fang();
        steg.fisch(a.ziel, { schild: alleNamen(a.ziel), klasse: 'gefangen' });
        ctx.sag(`${lob()} ${alleNamen(a.ziel)}`, 'gut');
        await warte(2600);
        fertig(fehler);
        return;
      }
      fehler++;
      klang.hmm();
      ctx.sag(`Hier beißt nichts an. ${wurfHinweis(a, steg.g, fehler)}`, 'hmm');
      if (fehler === 2) steg.fisch(a.ziel, { schild: null, klasse: 'schatten' });
      sperren(ctx, false);
    });
  });
}

// ---------- Platz 2: Neue Namen ----------

/** Zähler bei Zehnteln/Hundertsteln: 0,75 → 75/100 */
function alsZehnerBruch(a) {
  const k = Math.max(1, stellen(a));
  return zahl((a.z * 10 ** k) / a.n, 10 ** k);
}

function namenErklaerung(a, richtig) {
  const f = zahlHTML(a.fisch);
  const r = zahlHTML(richtig);
  switch (a.typ) {
    case 'kuerzen': return `${f} = ${r}: Zähler und Nenner geteilt durch ${a.fisch.n / richtig.n}.`;
    case 'erweitern': return `${f} = ${r}: Zähler und Nenner mal ${richtig.n / a.fisch.n}.`;
    case 'zuDezimal': return stellen(a.fisch) ? `${f} = ${zahlHTML(alsZehnerBruch(a.fisch))} = ${r}` : `${f} = ${r}`;
    case 'zuProzent': return `${f} = ${zahlHTML(zahl((a.fisch.z * 100) / a.fisch.n, 100))} = ${r}`;
    default: return `${f} = ${zahlHTML(alsZehnerBruch(a.fisch))} = ${r}`;
  }
}

function namenHinweis(a, gewaehlt) {
  switch (a.typ) {
    case 'kuerzen':
      if (gleich(gewaehlt, a.fisch)) return 'Richtiger Fisch – aber da geht noch mehr: Kürze weiter!';
      return 'Beim Kürzen teilst du Zähler und Nenner durch dieselbe Zahl. Schau: Auf den größeren Planken liegt der Fisch immer noch genau auf einer Kante.';
    case 'erweitern':
      return `Erweitern heißt: Jede Planke wird in gleich viele kleinere Planken zersägt. Jetzt sind es ${nennerName(a.hilfsRaster)} – zähl bis zum Fisch.`;
    case 'zuDezimal':
      return `Erweitere auf Zehntel oder Hundertstel, dann kannst du die Dezimalzahl ablesen. Die Planken zeigen jetzt ${nennerName(a.hilfsRaster)}.`;
    case 'zuProzent':
      return 'Prozent heißt Hundertstel: Der ganze Steg ist 100 %, jede große Planke 10 %.';
    default: {
      const zb = alsZehnerBruch(a.fisch);
      return `${zahlHTML(a.fisch)} sind ${zb.z} ${nennerName(zb.n)}. Schreib das als Bruch und kürze.`;
    }
  }
}

function spieleNamen(ctx, a) {
  return new Promise((fertig) => {
    const { steg } = ctx;
    const richtig = a.optionen[a.richtig];
    let fehler = 0;
    steg.leeren();
    steg.schwimmer(false);
    steg.setzeMax(a.max);
    steg.raster(a.raster);
    const marke = steg.fisch(a.fisch);
    ctx.aufgabe(`${zahlHTML(a.fisch)} <span class="frage">${a.frage}</span>`, `${sprechText(a.fisch)}. ${a.frage.replace(' (gekürzt)', '')}`);
    if (ctx.erste) ctx.sag('Ein Fisch kann viele Namen haben – er bleibt trotzdem an derselben Stelle. Welcher Name passt?');

    const hilfe = (mitSchrift) => steg.raster(a.hilfsRaster, { beschriftung: mitSchrift ? richtig.form : null });

    ctx.steuerung.innerHTML = `<div class="antworten">${a.optionen.map((o, i) => `
      <button class="knopf antwort" data-i="${i}">${zahlHTML(o)}</button>`).join('')}</div>`;
    ctx.steuerung.querySelectorAll('.antwort').forEach((b) => b.addEventListener('click', async () => {
      const i = Number(b.dataset.i);
      if (i === a.richtig) {
        sperren(ctx, true);
        b.classList.add('richtig');
        klang.richtig();
        hilfe(true);
        marke.querySelector('.schild').innerHTML = `${zahlHTML(a.fisch)} = ${zahlHTML(richtig)}`;
        ctx.sag(`${lob()} ${namenErklaerung(a, richtig)}`, 'gut');
        await warte(3000);
        fertig(fehler);
        return;
      }
      fehler++;
      klang.hmm();
      b.disabled = true;
      b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 });
      ctx.sag(namenHinweis(a, a.optionen[i]), 'hmm');
      hilfe(fehler >= 2);
      if (fehler >= 2) ctx.steuerung.querySelector(`[data-i="${a.richtig}"]`).classList.add('tipp');
    }));
  });
}

// ---------- Platz 3: Wettangeln ----------

function spieleOrdnen(ctx, a) {
  return new Promise((fertig) => {
    const { steg } = ctx;
    const gefangen = new Set();
    let fehler = 0;
    let hier = 0;
    let beschaeftigt = false;
    steg.leeren();
    steg.schwimmer(false);
    steg.setzeMax(a.max);
    steg.raster(10);
    ctx.steuerung.innerHTML = '';
    ctx.aufgabe('Fang die Fische der Größe nach – den kleinsten zuerst!', 'Fang die Fische der Größe nach. Den kleinsten zuerst!');
    if (ctx.erste) ctx.sag('Tipp auf den kleinsten Fisch. Er schwimmt dann an seinen Platz am Steg.');
    const gemischt = new Set(a.fische.map((f) => f.form)).size > 1;

    steg.schwarm(a.fische, async (i, knopf) => {
      if (beschaeftigt || ctx.weg) return;
      const soll = kleinsterOffen(a.fische, gefangen);
      if (i !== soll) {
        fehler++;
        hier++;
        klang.hmm();
        knopf.animate([{ transform: 'rotate(-12deg)' }, { transform: 'rotate(12deg)' }, { transform: 'none' }], { duration: 350 });
        const tipp = gemischt ? 'Tipp: Denk dir alle als Dezimalzahl.' : 'Tipp: Ist der Bruch näher an 0, an einem Halben oder an 1?';
        ctx.sag(`${zahlHTML(a.fische[i])} ist nicht der kleinste. ${hier >= 2 ? 'Der leuchtende Fisch ist kleiner.' : tipp}`, 'hmm');
        if (hier >= 2) steg.schwarmEl.querySelector(`[data-i="${soll}"]`)?.classList.add('tipp');
        return;
      }
      beschaeftigt = true;
      hier = 0;
      klang.richtig();
      steg.schwarmEl.querySelectorAll('.tipp').forEach((e) => e.classList.remove('tipp'));
      gefangen.add(i);
      await steg.schwimmHin(knopf, a.fische[i]);
      beschaeftigt = false;
      if (gefangen.size < a.fische.length) {
        ctx.sag(`${lob()} Und welcher kommt als Nächstes?`, 'gut');
        return;
      }
      ctx.sag(`${lob()} Alle Fische schwimmen der Größe nach am Steg.`, 'gut');
      await warte(2600);
      fertig(fehler);
    });
  });
}

// ---------- Platz 4: Lange Leine ----------

function spieleAddieren(ctx, a) {
  return new Promise((fertig) => {
    const { steg } = ctx;
    const form = a.a.form;
    let fehler = 0;
    steg.leeren();
    steg.setzeMax(a.max);
    steg.raster(a.raster);
    steg.schwimmer(true, { anzeige: true, form });
    steg.schwimmerSetzen(0);
    const leineA = steg.leine(0, wert(a.a), zahlHTML(a.a), ORANGE);
    const leineB = steg.leine(wert(a.a), wert(a.summe), zahlHTML(a.b), BLAU);
    ctx.aufgabe(`${zahlHTML(a.a)} + ${zahlHTML(a.b)} = ?`, `${sprechText(a.a)} plus ${sprechText(a.b)}`);
    if (ctx.erste) {
      ctx.sag(a.rasterWahl
        ? 'Zwei Leinen hintereinander. Wähle Planken, bei denen beide Leinen genau an einer Kante enden. Dann setz den Schwimmer ans Ende!'
        : 'Zwei Leinen hintereinander. Setz den Schwimmer ans Ende der blauen Leine und wirf aus!');
    }
    knopfLeiste(ctx);

    const markiere = () => {
      leineA.classList.toggle('passt', passtAufRaster(a.a, steg.g));
      leineB.classList.toggle('passt', passtAufRaster(a.summe, steg.g) && passtAufRaster(a.a, steg.g));
      ctx.steuerung.querySelectorAll('.raster-knopf').forEach((b) => b.classList.toggle('an', Number(b.dataset.g) === steg.g));
    };
    if (a.rasterWahl) {
      const wahl = ctx.steuerung.querySelector('.raster-wahl');
      wahl.hidden = false;
      wahl.innerHTML = `<span>Planken:</span>${a.rasterWahl.map((g) => `<button class="knopf klein raster-knopf" data-g="${g}">${nennerName(g)}</button>`).join('')}`;
      wahl.addEventListener('click', (e) => {
        const b = e.target.closest('.raster-knopf');
        if (!b || b.disabled) return;
        klang.tipp();
        steg.raster(Number(b.dataset.g));
        markiere();
      });
    }
    markiere();

    ctx.steuerung.querySelector('#werfen').addEventListener('click', async () => {
      sperren(ctx, true);
      klang.platsch();
      steg.platsch();
      await warte(650);
      if (ctx.weg) return;
      const g = steg.g;
      if (pruefeSumme(a, steg.k, g)) {
        klang.richtig();
        await steg.fang();
        const s = zahlHTML(a.summe);
        let weg = '';
        if (form === 'bruch' && a.a.n !== a.b.n) {
          weg = `Mit ${nennerName(g, 'dativ')}: ${zahlHTML(zahl((a.a.z * g) / a.a.n, g))} + ${zahlHTML(zahl((a.b.z * g) / a.b.n, g))} = ${zahlHTML(zahl(steg.k, g))}${steg.k === a.summe.z && g === a.summe.n ? '' : ` = ${s}`}`;
        } else if (form === 'bruch' && a.summe.n !== g) weg = `${zahlHTML(zahl(steg.k, g))} = ${s} (gekürzt)`;
        steg.fisch(a.summe, { schild: `${zahlHTML(a.a)} + ${zahlHTML(a.b)} = ${s}`, klasse: 'gefangen' });
        ctx.sag(`${lob()} ${weg}`, 'gut');
        await warte(form === 'bruch' && a.a.n !== a.b.n ? 3400 : 2600);
        fertig(fehler);
        return;
      }
      fehler++;
      klang.hmm();
      const passt = passtAufRaster(a.a, g) && passtAufRaster(a.summe, g);
      let hinweis = passt ? 'Zähl die Planken von der 0 bis zum Ende der blauen Leine.'
        : `Die Leinen enden nicht genau an einer Plankenkante.${a.rasterWahl ? ` Probier andere Planken – welche passen zu ${form === 'bruch' ? `${nennerName(a.a.n, 'dativ')} und ${nennerName(a.b.n, 'dativ')}` : 'beiden Zahlen'}?` : ''}`;
      if (fehler >= 2) {
        if (!passt && a.rasterWahl) {
          const gut = a.rasterWahl.find((x) => passtAufRaster(a.a, x) && passtAufRaster(a.summe, x)) || kgV(a.a.n, a.b.n);
          steg.raster(gut);
          markiere();
          hinweis = `Mit ${nennerName(gut, 'dativ')} passt es: Beide Leinen enden an einer Kante. Siehst du den Schatten?`;
        } else hinweis = `Siehst du den Schatten im Wasser? ${hinweis}`;
        if (fehler === 2) steg.fisch(a.summe, { schild: null, klasse: 'schatten' });
      }
      ctx.sag(`Hier beißt nichts an. ${hinweis}`, 'hmm');
      sperren(ctx, false);
      markiere();
    });
  });
}

const SPIELE = { zielwurf: spieleWurf, namen: spieleNamen, ordnen: spieleOrdnen, addieren: spieleAddieren };

zeigeStart();
