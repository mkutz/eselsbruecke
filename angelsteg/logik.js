// Angelsteg: Rechenlogik für Brüche, Dezimalzahlen und Prozent – ohne Bildschirm, damit sie testbar ist.
//
// Eine „Zahl“ ist immer ein Bruch z/n (der genaue Wert) plus die Form, in der sie gezeigt wird:
// 'bruch' (3/4), 'dezimal' (0,75) oder 'prozent' (75 %).

export function ggT(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
export const kgV = (a, b) => (a / ggT(a, b)) * b;

export const zahl = (z, n, form = 'bruch') => ({ z, n, form });
export function gekuerzt({ z, n }) {
  const t = ggT(z, n) || 1;
  return { z: z / t, n: n / t };
}
export const wert = (a) => a.z / a.n;
export const gleich = (a, b) => a.z * b.n === b.z * a.n;
export const istGekuerzt = (a) => ggT(a.z, a.n) === 1;
export const summe = (a, b) => gekuerzt({ z: a.z * b.n + b.z * a.n, n: a.n * b.n });
/** Liegt die Zahl genau auf einer Plankenkante, wenn der Steg in g Planken pro Ganzes geteilt ist? */
export const passtAufRaster = (a, g) => (a.z * g) % a.n === 0;

/** Anzahl der Nachkommastellen, falls die Dezimalzahl abbricht (höchstens 3), sonst null. */
export function stellen(a) {
  const { n } = gekuerzt(a);
  for (let k = 0; k <= 3; k++) if (10 ** k % n === 0) return k;
  return null;
}

export function dezimalText(a) {
  const k = stellen(a);
  if (k === null) return null;
  const g = gekuerzt(a);
  const s = String(g.z * (10 ** k / g.n)).padStart(k + 1, '0');
  return k ? `${s.slice(0, -k)},${s.slice(-k)}` : s;
}

export function prozentText(a) {
  const d = dezimalText({ z: a.z * 100, n: a.n });
  return d === null ? null : `${d} %`;
}

export function text(a) {
  if (a.form === 'dezimal') return dezimalText(a);
  if (a.form === 'prozent') return prozentText(a);
  return `${a.z}/${a.n}`;
}

const NENNER = {
  2: ['Halb', 'Halbe', 'Halben'],
  3: ['Drittel'], 4: ['Viertel'], 5: ['Fünftel'], 6: ['Sechstel'], 7: ['Siebtel'], 8: ['Achtel'],
  9: ['Neuntel'], 10: ['Zehntel'], 12: ['Zwölftel'], 16: ['Sechzehntel'], 20: ['Zwanzigstel'],
  24: ['Vierundzwanzigstel'], 25: ['Fünfundzwanzigstel'], 50: ['Fünfzigstel'], 100: ['Hundertstel'],
};
/** Name der Planken: fall 'ein' (ein Viertel), 'viele' (drei Viertel), 'dativ' (in Vierteln). */
export function nennerName(n, fall = 'viele') {
  const [ein, viele = ein, dativ = `${viele}n`] = NENNER[n] || [`${n}tel`];
  return { ein, viele, dativ }[fall];
}

/** So liest Emil die Zahl vor. */
export function sprechText(a) {
  if (a.form === 'bruch') return a.z === 1 ? `ein ${nennerName(a.n, 'ein')}` : `${a.z} ${nennerName(a.n)}`;
  if (a.form === 'prozent') return prozentText(a).replace(' %', ' Prozent');
  return dezimalText(a);
}

/** Welche Planken zeigen eine Zahl am besten? */
export function rasterFuer(a) {
  if (a.form === 'bruch') return a.n;
  const k = stellen(a);
  if (k !== null && k <= 1) return 10;
  if (k === 2) return 100;
  return gekuerzt(a).n;
}

/** Was der Schwimmer auf Planke k bei g Planken pro Ganzes anzeigt. */
export function ablesen(k, g, form = 'bruch') {
  return form === 'bruch' ? `${k}/${g}` : text(zahl(k, g, form));
}

// ---------- Zufall ----------

const wuerfel = (rnd, min, max) => min + Math.floor(rnd() * (max - min + 1));
const waehle = (rnd, liste) => liste[Math.floor(rnd() * liste.length)];
export function mische(rnd, liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

const ENDLICH = [2, 4, 5, 10, 20, 25];
/** Für Zahlen über 1 nur die freundlichen Nenner (kein 39/25). */
const endlich = (bis, mitAchteln = false) => (bis > 1 ? [2, 4, 5, 10] : ENDLICH).concat(mitAchteln ? [8] : []);
const FORMEN = ['bruch', 'dezimal', 'prozent'];

/** Ein gekürzter Bruch mit einem der Nenner, Wert zwischen 0 und `bis` (ohne ganze Zahlen). */
function zufallsBruch(rnd, nenner, bis = 1) {
  for (;;) {
    const n = waehle(rnd, nenner);
    const z = wuerfel(rnd, 1, n * bis - 1);
    if (ggT(z, n) === 1) return { z, n };
  }
}

function zufallsDezimal(rnd) {
  // Zehntel (0,7) oder Hundertstel in Fünferschritten (0,35)
  const b = rnd() < 0.5 ? { z: wuerfel(rnd, 1, 9), n: 10 } : { z: wuerfel(rnd, 0, 9) * 10 + 5, n: 100 };
  return gekuerzt(b);
}

// ---------- Angelplätze ----------

export const PLAETZE = {
  zielwurf: {
    titel: 'Zielwurf',
    text: 'Wirf die Angel genau dorthin, wo der Fisch schwimmt.',
    runde: 5,
    stufen: [
      { name: 'Stufe 1', beschreibung: 'Brüche bis 1' },
      { name: 'Stufe 2', beschreibung: 'Dezimalzahlen und Prozent' },
      { name: 'Stufe 3', beschreibung: 'Gemischt bis 2 – die Planken passen nicht immer' },
    ],
  },
  namen: {
    titel: 'Neue Namen',
    text: 'Ein Fisch, viele Namen: erweitern, kürzen, umwandeln.',
    runde: 5,
    stufen: [
      { name: 'Stufe 1', beschreibung: 'Erweitern und kürzen' },
      { name: 'Stufe 2', beschreibung: 'Bruch, Dezimalzahl und Prozent' },
      { name: 'Stufe 3', beschreibung: 'Alles gemischt' },
    ],
  },
  ordnen: {
    titel: 'Wettangeln',
    text: 'Fang die Fische der Größe nach – den kleinsten zuerst.',
    runde: 3,
    stufen: [
      { name: 'Stufe 1', beschreibung: 'Drei Brüche' },
      { name: 'Stufe 2', beschreibung: 'Vier Fische, gemischt' },
      { name: 'Stufe 3', beschreibung: 'Fünf Fische bis 2, eng beieinander' },
    ],
  },
  addieren: {
    titel: 'Lange Leine',
    text: 'Zwei Leinen hintereinander: Wie lang sind sie zusammen?',
    runde: 5,
    stufen: [
      { name: 'Stufe 1', beschreibung: 'Gleiche Nenner' },
      { name: 'Stufe 2', beschreibung: 'Verschiedene Nenner – passende Planken finden' },
      { name: 'Stufe 3', beschreibung: 'Dezimalzahlen' },
    ],
  },
};

export function aufgabe(platz, stufe, rnd = Math.random) {
  return { zielwurf: wurfAufgabe, namen: namenAufgabe, ordnen: ordnenAufgabe, addieren: addierAufgabe }[platz](stufe, rnd);
}

// ----- Zielwurf -----

export function wurfAufgabe(stufe, rnd = Math.random) {
  if (stufe === 0) {
    const b = zufallsBruch(rnd, [2, 3, 4, 5, 6, 8, 10]);
    return { art: 'zielwurf', ziel: zahl(b.z, b.n), max: 1, raster: b.n };
  }
  if (stufe === 1) {
    const b = zufallsDezimal(rnd);
    const ziel = zahl(b.z, b.n, rnd() < 0.5 ? 'dezimal' : 'prozent');
    return { art: 'zielwurf', ziel, max: 1, raster: rasterFuer(ziel) };
  }
  const b = zufallsBruch(rnd, [2, 3, 4, 5, 6, 8, 10, 12], 2);
  const form = stellen(b) !== null && stellen(b) <= 2 ? waehle(rnd, FORMEN) : 'bruch';
  const ziel = zahl(b.z, b.n, form);
  const andere = [2, 3, 4, 5, 6, 8, 10, 12, 20].filter((g) => g !== rasterFuer(ziel) && g !== b.n && passtAufRaster(b, g));
  return { art: 'zielwurf', ziel, max: wert(b) > 1 ? 2 : 1, raster: andere.length ? waehle(rnd, andere) : b.n };
}

export const pruefeWurf = (a, k, g) => k * a.ziel.n === a.ziel.z * g;

// ----- Neue Namen -----

/**
 * Füllt die Auswahl mit falschen Antworten auf. Kandidaten, die denselben Wert wie die
 * richtige Antwort haben, fliegen raus – außer sie sind ausdrücklich erlaubt (z. B. halb gekürzt).
 */
function auswahl(rnd, richtig, kandidaten, erlaubtGleich = []) {
  const optionen = [richtig, ...erlaubtGleich];
  const schon = new Set(optionen.map(text));
  // Falls die typischen Fehler nicht reichen: Nachbarn der richtigen Antwort
  const nachbarn = [1, -1, 2, -2, 3, 4, 5].map((d) => zahl(richtig.z + d, richtig.n, richtig.form));
  for (const k of [...kandidaten, ...nachbarn]) {
    if (optionen.length >= 4) break;
    if (!k || k.z <= 0 || k.n <= 0 || !Number.isInteger(k.z) || !Number.isInteger(k.n)) continue;
    const t = text(k);
    if (t === null || schon.has(t) || gleich(k, richtig)) continue;
    if (Number.isInteger(wert(k)) && !Number.isInteger(wert(richtig))) continue; // 4/2 oder „1“ wären zu leicht zu verwerfen
    schon.add(t);
    optionen.push(k);
  }
  const gemischt = mische(rnd, optionen);
  return { optionen: gemischt, richtig: gemischt.indexOf(richtig) };
}

/** Ziffern hintereinander gelesen: 3/4 → 0,34 – ein typischer Fehler. */
const zusammengeklebt = (z, n) => ({ z: Number(`${z}${n}`), n: 10 ** String(`${z}${n}`).length });

export const NAMEN_TYPEN = [['kuerzen', 'erweitern'], ['zuDezimal', 'zuProzent', 'zuBruch'],
  ['kuerzen', 'erweitern', 'zuDezimal', 'zuProzent', 'zuBruch']];

export function namenAufgabe(stufe, rnd = Math.random, typ = waehle(rnd, NAMEN_TYPEN[stufe])) {
  const bis = stufe === 2 ? 2 : 1;
  let fisch; let frage; let richtig; let kandidaten; let erlaubtGleich = [];

  if (typ === 'kuerzen') {
    const r = zufallsBruch(rnd, [2, 3, 4, 5, 6]);
    const m = waehle(rnd, [2, 3, 4].filter((f) => r.n * f <= 20));
    fisch = zahl(r.z * m, r.n * m);
    richtig = zahl(r.z, r.n);
    frage = 'Kürze so weit wie möglich.';
    if (m === 4) erlaubtGleich = [zahl(r.z * 2, r.n * 2)];
    kandidaten = mische(rnd, [
      zahl(fisch.z, r.n), zahl(r.z, fisch.n), zahl(r.z + 1, r.n), zahl(r.z, r.n + 1),
      zahl(Math.max(1, r.z - 1), r.n), zahl(fisch.z - 1, fisch.n - 1),
    ]);
  } else if (typ === 'erweitern') {
    const r = zufallsBruch(rnd, [2, 3, 4, 5, 6]);
    const m = waehle(rnd, [2, 3, 4].filter((f) => r.n * f <= 24 && NENNER[r.n * f]));
    const N = r.n * m;
    fisch = zahl(r.z, r.n);
    richtig = zahl(r.z * m, N);
    frage = `Wie heißt der Fisch in ${nennerName(N, 'dativ')}?`;
    kandidaten = mische(rnd, [
      zahl(r.z + N - r.n, N), zahl(r.z, N), zahl(r.z * m + 1, N), zahl(r.z * m - 1, N), zahl(r.z * m + 2, N),
    ]);
  } else if (typ === 'zuDezimal') {
    const r = zufallsBruch(rnd, endlich(bis, stufe === 2), bis);
    fisch = zahl(r.z, r.n);
    richtig = zahl(r.z, r.n, 'dezimal');
    frage = 'Wie heißt der Fisch als Dezimalzahl?';
    const d = (b) => zahl(b.z, b.n, 'dezimal');
    kandidaten = mische(rnd, [
      d(zusammengeklebt(r.z, r.n)), d({ z: r.z, n: 10 }), d(summe(r, { z: 1, n: 10 })),
      d(summe(r, { z: -1, n: 10 })), d({ z: r.n, n: 10 }),
    ]);
  } else if (typ === 'zuProzent') {
    const r = zufallsBruch(rnd, endlich(bis, stufe === 2), bis);
    fisch = zahl(r.z, r.n, stellen(r) <= 2 && rnd() < 0.4 ? 'dezimal' : 'bruch');
    richtig = zahl(r.z, r.n, 'prozent');
    frage = 'Wie viel Prozent sind das?';
    const p = (b) => zahl(b.z, b.n, 'prozent');
    const ziffern = (dezimalText(r).split(',')[1] || '0').replace(/^0+/, '') || '0';
    kandidaten = mische(rnd, [
      fisch.form === 'bruch' ? p({ z: Number(`${r.z}${r.n}`), n: 100 }) : p({ z: Number(ziffern), n: 1000 }),
      p({ z: Number(ziffern), n: 100 }), p(summe(r, { z: 1, n: 10 })), p(summe(r, { z: -1, n: 10 })),
      p({ z: r.z, n: 100 }), p(summe(r, { z: 1, n: 20 })),
    ]);
  } else {
    const r = rnd() < 0.5 || stufe === 1 ? zufallsDezimal(rnd) : zufallsBruch(rnd, endlich(bis), bis);
    fisch = zahl(r.z, r.n, rnd() < 0.5 ? 'dezimal' : 'prozent');
    richtig = zahl(r.z, r.n);
    frage = 'Welcher Bruch ist das? (gekürzt)';
    const ziffern = Number((dezimalText(r).split(',')[1] || '0'));
    kandidaten = mische(rnd, [
      zahl(1, ziffern), zahl(Math.floor(ziffern / 10) || 1, ziffern % 10 || 10), zahl(r.z + 1, r.n),
      zahl(r.z, r.n + 1), zahl(Math.max(1, r.z - 1), r.n), zahl(r.n, r.z + r.n),
    ]);
  }

  return {
    art: 'namen', typ, fisch, frage, ...auswahl(rnd, richtig, kandidaten, erlaubtGleich),
    max: wert(fisch) > 1 ? 2 : 1,
    raster: rasterFuer(fisch),
    hilfsRaster: typ === 'zuBruch' ? richtig.n : rasterFuer(richtig),
  };
}

// ----- Wettangeln (ordnen) -----

export function ordnenAufgabe(stufe, rnd = Math.random) {
  const anzahl = [3, 4, 5][stufe];
  const max = stufe === 2 ? 2 : 1;
  const abstand = [0.06, 0.05, 0.03][stufe] * max;
  for (;;) {
    const fische = [];
    for (let versuch = 0; fische.length < anzahl && versuch < 200; versuch++) {
      let b; let form = 'bruch';
      if (stufe === 0) b = zufallsBruch(rnd, [2, 3, 4, 5, 6, 8, 10, 12]);
      else if (stufe === 1) {
        b = rnd() < 0.5 ? zufallsBruch(rnd, ENDLICH) : zufallsDezimal(rnd);
        form = waehle(rnd, FORMEN);
      } else {
        b = zufallsBruch(rnd, [2, 3, 4, 5, 6, 8, 10, 12, 20], 2);
        form = stellen(b) !== null && stellen(b) <= 2 ? waehle(rnd, FORMEN) : 'bruch';
      }
      if (fische.every((f) => Math.abs(wert(f) - wert(b)) >= abstand)) fische.push(zahl(b.z, b.n, form));
    }
    // Mindestens zwei verschiedene Formen, wenn gemischt
    if (fische.length === anzahl && (stufe === 0 || new Set(fische.map((f) => f.form)).size > 1)) {
      return { art: 'ordnen', fische, max };
    }
  }
}

export function kleinsterOffen(fische, gefangen) {
  let best = -1;
  fische.forEach((f, i) => {
    if (!gefangen.has(i) && (best < 0 || wert(f) < wert(fische[best]))) best = i;
  });
  return best;
}

// ----- Lange Leine (addieren) -----

const PAARE = [[2, 4], [2, 8], [4, 8], [3, 6], [2, 3], [3, 4], [2, 6], [4, 6], [2, 5], [2, 10], [5, 10], [3, 12], [4, 12], [6, 12]];
export const RASTER_WAHL = { bruch: [2, 3, 4, 5, 6, 8, 10, 12], dezimal: [10, 100] };

export function addierAufgabe(stufe, rnd = Math.random) {
  let a; let b; let rasterWahl = null; let raster;
  if (stufe === 0) {
    const n = waehle(rnd, [3, 4, 5, 6, 8, 10, 12]);
    const za = wuerfel(rnd, 1, n - 2);
    const zb = wuerfel(rnd, 1, n - 1 - za);
    a = zahl(za, n);
    b = zahl(zb, n);
    raster = n;
  } else if (stufe === 1) {
    const [na, nb] = mische(rnd, waehle(rnd, PAARE));
    const ra = zufallsBruch(rnd, [na]);
    const rb = zufallsBruch(rnd, [nb]);
    a = zahl(ra.z, ra.n);
    b = zahl(rb.z, rb.n);
    rasterWahl = RASTER_WAHL.bruch;
    raster = a.n;
  } else {
    const ra = zufallsDezimal(rnd);
    const rb = zufallsDezimal(rnd);
    a = zahl(ra.z, ra.n, 'dezimal');
    b = zahl(rb.z, rb.n, 'dezimal');
    rasterWahl = RASTER_WAHL.dezimal;
    raster = 10;
  }
  const s = summe(a, b);
  return {
    art: 'addieren', a, b, summe: zahl(s.z, s.n, a.form), max: wert(s) > 1 ? 2 : 1, raster, rasterWahl,
  };
}

export const pruefeSumme = (a, k, g) => k * a.summe.n === a.summe.z * g;
