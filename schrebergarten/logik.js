// Schrebergarten: Größen umrechnen, Einheitentafel, Beete vermessen, vergleichen – ohne Bildschirm, testbar.
//
// Alle Werte sind ganze Zahlen in der kleinsten Einheit (mm, mm², mm³, mg, s).
// So gibt es keine Rundungsfehler: 3,05 m² sind 3 050 000 mm².

// ---------- Größen ----------

/**
 * tafel: [Einheit, Zehnerpotenz zur kleinsten Einheit, Stellen in der Einheitentafel]
 * Die Stellen sagen, wie viele Ziffern eine Einheit hat, bevor die nächstgrößere beginnt:
 * bei Flächen immer 2 (Umrechnungszahl 100), bei Volumen und Massen 3 (1000).
 */
export const GROESSEN = {
  laenge: {
    name: 'Längen', symbol: '📏',
    tafel: [['km', 6, 3], ['m', 3, 3], ['dm', 2, 1], ['cm', 1, 1], ['mm', 0, 1]],
    auch: {},
  },
  flaeche: {
    name: 'Flächen', symbol: '🟩',
    tafel: [['km²', 12, 2], ['ha', 10, 2], ['a', 8, 2], ['m²', 6, 2], ['dm²', 4, 2], ['cm²', 2, 2], ['mm²', 0, 2]],
    auch: {},
  },
  volumen: {
    name: 'Volumen', symbol: '🪣',
    tafel: [['m³', 9, 3], ['dm³', 6, 3], ['cm³', 3, 3], ['mm³', 0, 3]],
    auch: { l: 6, ml: 3 },
  },
  masse: {
    name: 'Massen', symbol: '⚖️',
    tafel: [['t', 9, 3], ['kg', 6, 3], ['g', 3, 3], ['mg', 0, 3]],
    auch: {},
  },
  zeit: {
    name: 'Zeit', symbol: '⏰',
    zeit: true,
    // Einheit und Sekunden
    einheiten: [['d', 86400], ['h', 3600], ['min', 60], ['s', 1]],
  },
};

export const GROESSEN_IDS = Object.keys(GROESSEN);

/** Zehnerpotenz einer Einheit (bei Zeit: Sekunden je Einheit). */
export function potenz(gid, e) {
  const g = GROESSEN[gid];
  if (g.zeit) return g.einheiten.find(([x]) => x === e)[1];
  const t = g.tafel.find(([x]) => x === e);
  if (t) return t[1];
  if (e in g.auch) return g.auch[e];
  throw new Error(`Einheit ${e} gibt es bei ${gid} nicht`);
}

/** Welche Spalte der Einheitentafel eine Einheit meint (l → dm³). */
export function tafelEinheit(gid, e) {
  const g = GROESSEN[gid];
  if (g.zeit) return null;
  const p = potenz(gid, e);
  return g.tafel.find(([, q]) => q === p)[0];
}

/** Umrechnungszahl zwischen zwei Einheiten, z. B. m² → dm²: 100. */
export function umrechnungszahl(gid, gross, klein) {
  const g = GROESSEN[gid];
  if (g.zeit) return potenz(gid, gross) / potenz(gid, klein);
  return 10 ** (potenz(gid, gross) - potenz(gid, klein));
}

// ---------- Zahlen als Text ----------

/** n (in der kleinsten Einheit) in einer Einheit mit Zehnerpotenz p: wertText(3050000, 6) → "3,05" */
export function wertText(n, p) {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`ungültiger Wert ${n}`);
  if (p === 0) return String(n);
  const s = String(n).padStart(p + 1, '0');
  const ganz = s.slice(0, s.length - p);
  const rest = s.slice(s.length - p).replace(/0+$/, '');
  return rest ? `${ganz},${rest}` : ganz;
}

/** Eingabe vereinheitlichen: " 03,50" → "3,5". Unlesbares → null. */
export function normZahl(t) {
  const s = String(t ?? '').replace(/\s/g, '').replace('.', ',');
  const m = /^(\d*)(?:,(\d*))?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  const ganz = (m[1] || '0').replace(/^0+(?=\d)/, '');
  const rest = (m[2] || '').replace(/0+$/, '');
  return rest ? `${ganz},${rest}` : ganz;
}

/** Text → ganze Zahl in Einheiten mit Zehnerpotenz p, wenn es genau aufgeht. */
export function ausText(t, p) {
  const z = normZahl(t);
  if (z === null) return null;
  const [ganz, rest = ''] = z.split(',');
  if (rest.length > p) return null;
  return Number(ganz + rest.padEnd(p, '0'));
}

export const nachkomma = (t) => (t.split(',')[1] || '').length;
export const vorkomma = (t) => t.split(',')[0].length;

/** Dieselben Ziffern, nur das Komma woanders? („3,5“ und „350“) */
export function nurKommaFalsch(a, b) {
  const kern = (x) => x.replace(',', '').replace(/^0+/, '').replace(/0+$/, '');
  return a !== b && kern(a) === kern(b) && kern(a) !== '';
}

/** Komma um k Stellen nach rechts (k < 0: nach links) verschieben. */
export function verschiebe(t, k) {
  const z = normZahl(t);
  const [ganz, rest = ''] = z.split(',');
  const ziffern = ganz + rest;
  let komma = ganz.length + k;
  let s = ziffern;
  if (komma > s.length) s = s.padEnd(komma, '0');
  if (komma < 0) { s = '0'.repeat(-komma) + s; komma = 0; }
  return normZahl(`${s.slice(0, komma) || '0'},${s.slice(komma)}`);
}

// ---------- Zufall ----------

const ganzZufall = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const wahl = (rnd, liste) => liste[Math.floor(rnd() * liste.length)];
export function mische(liste, rnd = Math.random) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/** Eine „schöne“ Zahl mit wenigen gültigen Ziffern: 4, 25, 305, 120 … */
function schoeneZiffern(rnd, stellen) {
  if (stellen === 1) return ganzZufall(rnd, 1, 9);
  if (stellen === 2) return wahl(rnd, [12, 15, 24, 25, 35, 45, 48, 56, 64, 75, 82, 95, 13, 37]);
  return wahl(rnd, [105, 125, 205, 250, 305, 375, 408, 450, 625, 704, 120, 360, 802, 115]);
}

// ---------- Platz 1: Kommakäfer (Umrechnen) ----------

/**
 * Eine Aufgabe sieht so aus:
 *   links:   [[zahl, einheit], …]   z. B. [['3', 'm²'], ['5', 'dm²']]
 *   rechts:  [[zahl, einheit], …]   was rechts schon steht, vor der Lücke
 *   einheit: Einheit hinter der Lücke
 *   loesung: normierter Zahltext
 *   n, von, nach: für die Einheitentafel (Käfer sitzt erst hinter `von`, dann hinter `nach`)
 *   fallen:  [{ antwort, text }] – typische Fehler mit eigener Erklärung
 */
export function umrechnenAufgabe(gid, stufe, rnd = Math.random) {
  if (GROESSEN[gid].zeit) return mitFallen(zeitAufgabe(stufe, rnd));
  for (let i = 0; i < 500; i++) {
    const a = [einfachUmrechnen, kommaUmrechnen, gemischtUmrechnen][stufe](gid, rnd);
    if (a) return mitFallen({ art: 'umrechnen', gid, stufe, fallen: [], rechts: [], ...a });
  }
  throw new Error(`Keine Aufgabe für ${gid}, Stufe ${stufe}`);
}

/** Nur Fallen behalten, die wirklich falsch sind. */
function mitFallen(a) {
  return { ...a, fallen: (a.fallen || []).filter((f) => f.antwort && f.antwort !== a.loesung && /^\d/.test(f.antwort)) };
}

/** Zwei Einheiten aus der Tafel, `abstand` Spalten auseinander. Liter und Milliliter tauchen auch auf. */
function einheitenPaar(gid, rnd, abstand = 1) {
  const g = GROESSEN[gid];
  const i = ganzZufall(rnd, 0, g.tafel.length - 1 - abstand);
  let gross = g.tafel[i][0];
  let klein = g.tafel[i + abstand][0];
  if (gid === 'volumen') {
    if (gross === 'dm³' && rnd() < 0.5) gross = 'l';
    if (klein === 'dm³' && rnd() < 0.5) klein = 'l';
    if (klein === 'cm³' && gross === 'l' && rnd() < 0.6) klein = 'ml';
  }
  // Riesige und winzige Einheiten etwas seltener
  if ((gross === 'km²' || klein === 'mm²' || klein === 'mm³') && rnd() < 0.5) return einheitenPaar(gid, rnd, abstand);
  return { gross, klein };
}

const passt = (t) => nachkomma(t) <= 3 && vorkomma(t) <= 5 && t !== '0';

/** Falsche Umrechnungszahl (10 statt 100 oder 1000) – Fehlerantwort und Erklärung. */
function falscheZahl(gid, vonText, von, nach) {
  const g = GROESSEN[gid];
  const iv = g.tafel.findIndex(([e]) => e === tafelEinheit(gid, von));
  const in_ = g.tafel.findIndex(([e]) => e === tafelEinheit(gid, nach));
  const schritte = in_ - iv; // > 0: in kleinere Einheit
  const richtig = potenz(gid, von) - potenz(gid, nach);
  if (Math.abs(schritte) === Math.abs(richtig)) return [];
  const [gross, klein] = schritte > 0 ? [von, nach] : [nach, von];
  return [{
    antwort: verschiebe(vonText, schritte),
    text: `Achtung: Von ${gross} zu ${klein} ist die Umrechnungszahl ${umrechnungszahl(gid, gross, klein)}, nicht ${10 ** Math.abs(schritte)}.`,
  }];
}

function einfachUmrechnen(gid, rnd) {
  const { gross, klein } = einheitenPaar(gid, rnd, 1);
  const k = rnd() < 0.6 ? ganzZufall(rnd, 2, 9) : wahl(rnd, [12, 15, 20, 25, 30, 40, 45, 50, 75]);
  const n = k * 10 ** potenz(gid, gross);
  const runter = rnd() < 0.6;
  const [von, nach] = runter ? [gross, klein] : [klein, gross];
  const links = wertText(n, potenz(gid, von));
  const loesung = wertText(n, potenz(gid, nach));
  if (vorkomma(links) > 6 || vorkomma(loesung) > 6) return null;
  return { links: [[links, von]], einheit: nach, loesung, n, von, nach, fallen: falscheZahl(gid, links, von, nach) };
}

function kommaUmrechnen(gid, rnd) {
  const { gross, klein } = einheitenPaar(gid, rnd, rnd() < 0.7 ? 1 : 2);
  const [von, nach] = rnd() < 0.5 ? [gross, klein] : [klein, gross];
  const s = schoeneZiffern(rnd, ganzZufall(rnd, 1, 3));
  const e = ganzZufall(rnd, Math.max(0, potenz(gid, klein) - 3), potenz(gid, gross) + 1);
  const n = s * 10 ** e;
  const links = wertText(n, potenz(gid, von));
  const loesung = wertText(n, potenz(gid, nach));
  if (!passt(links) || !passt(loesung)) return null;
  if (!links.includes(',') && !loesung.includes(',')) return null;
  if (/^0,00/.test(links) || /^0,00/.test(loesung)) return null;
  return { links: [[links, von]], einheit: nach, loesung, n, von, nach, fallen: falscheZahl(gid, links, von, nach) };
}

function gemischtUmrechnen(gid, rnd) {
  const { gross, klein } = einheitenPaar(gid, rnd, 1);
  if (gross === 'l' && klein === 'ml' && rnd() < 0.3) return null;
  const pg = potenz(gid, gross);
  const pk = potenz(gid, klein);
  const f = 10 ** (pg - pk);
  const a = ganzZufall(rnd, 1, 12);
  let b;
  if (f === 10) b = ganzZufall(rnd, 1, 9);
  else {
    b = schoeneZiffern(rnd, ganzZufall(rnd, 1, 2)) * 10 ** ganzZufall(rnd, 0, Math.log10(f) - 1);
    if (b >= f) return null;
  }
  const n = a * 10 ** pg + b * 10 ** pk;
  const alsGross = wertText(n, pg);
  const alsKlein = wertText(n, pk);
  const bText = String(b);
  if (!passt(alsGross) || !passt(alsKlein)) return null;
  const variante = wahl(rnd, ['zusammenGross', 'zusammenGross', 'zusammenKlein', 'zerlegen', 'zerlegenKlein']);
  const fallen = [];
  const falle = (antwort, text) => {
    const z = normZahl(antwort);
    if (z !== null) fallen.push({ antwort: z, text });
  };
  const ziffern = Math.log10(f);
  const stellenText = ziffern === 1 ? 'eine Stelle' : `${['', '', 'zwei', 'drei'][ziffern]} Stellen`;
  switch (variante) {
    case 'zusammenGross':
      falle(`${a},${b}`, `${b} ${klein} sind nicht 0,${b} ${gross}. Hinter dem Komma hat ${klein} ${stellenText} – schau in die Tafel.`);
      return { links: [[String(a), gross], [bText, klein]], einheit: gross, loesung: alsGross, n, von: klein, nach: gross, fallen };
    case 'zusammenKlein':
      falle(`${a}${b}`, `${a} ${gross} sind schon ${wertText(a * 10 ** pg, pk)} ${klein}. Dazu kommen noch ${b} ${klein}.`);
      return { links: [[String(a), gross], [bText, klein]], einheit: klein, loesung: alsKlein, n, von: klein, nach: klein, fallen };
    case 'zerlegen': {
      const nach = alsGross.split(',')[1] || '';
      falle(nach, `Die Ziffern hinter dem Komma sind noch keine ${klein}: ${klein} hat ${stellenText}. Füll mit Nullen auf!`);
      return { links: [[alsGross, gross]], rechts: [[String(a), gross]], einheit: klein, loesung: bText, n, von: gross, nach: klein, fallen };
    }
    default:
      return { links: [[alsKlein, klein]], rechts: [[String(a), gross]], einheit: klein, loesung: bText, n, von: klein, nach: klein, fallen };
  }
}

// ---------- Zeit (ohne Kommatafel: 60 statt 10) ----------

const ZEIT_PAARE = [['h', 'min'], ['min', 's'], ['d', 'h']];
const SEK = { d: 86400, h: 3600, min: 60, s: 1 };
const BRUCHTEILE = [['0,5', 1, 2], ['1,5', 3, 2], ['2,5', 5, 2], ['0,25', 1, 4], ['0,75', 3, 4], ['1,25', 5, 4]];
export const ZEIT_NAMEN = { d: 'Tag', h: 'Stunde', min: 'Minute', s: 'Sekunde' };

function zeitAufgabe(stufe, rnd) {
  const basis = { art: 'umrechnen', gid: 'zeit', stufe, fallen: [], rechts: [] };
  const [gross, klein] = wahl(rnd, stufe === 0 ? ZEIT_PAARE : [...ZEIT_PAARE, ZEIT_PAARE[0], ZEIT_PAARE[0]]);
  const f = SEK[gross] / SEK[klein];
  const hat = `Ein${gross === 'd' ? '' : 'e'} ${ZEIT_NAMEN[gross]} hat ${f} ${klein}, nicht 100.`;

  if (stufe === 0) {
    const k = ganzZufall(rnd, 2, gross === 'd' ? 5 : 9);
    const n = k * SEK[gross];
    if (rnd() < 0.6) {
      return { ...basis, links: [[String(k), gross]], einheit: klein, loesung: String(k * f), n, von: gross, nach: klein,
        fallen: [{ antwort: String(k * 100), text: hat }] };
    }
    return { ...basis, links: [[String(k * f), klein]], einheit: gross, loesung: String(k), n, von: klein, nach: gross,
      fallen: [{ antwort: normZahl(wertText(k * f, 2)), text: hat }] };
  }

  if (stufe === 1) {
    const variante = wahl(rnd, ['zusammen', 'zerlegen', 'komma', 'kommaZurueck']);
    const a = ganzZufall(rnd, 1, gross === 'd' ? 3 : 4);
    const b = gross === 'd' ? ganzZufall(rnd, 1, 23) : 5 * ganzZufall(rnd, 1, 11);
    const n = a * SEK[gross] + b * SEK[klein];
    if (variante === 'zusammen') {
      return { ...basis, links: [[String(a), gross], [String(b), klein]], einheit: klein, loesung: String(a * f + b), n, von: gross, nach: klein,
        fallen: [{ antwort: `${a}${b}`, text: `${a} ${gross} ${b} ${klein} sind nicht ${a}${b} ${klein}. ${hat}` }] };
    }
    if (variante === 'zerlegen') {
      return { ...basis, links: [[String(a * f + b), klein]], rechts: [[String(a), gross]], einheit: klein, loesung: String(b), n, von: klein, nach: gross,
        fallen: [{ antwort: String(a * f + b - a * 100), text: hat }] };
    }
    const [x, z, nn] = wahl(rnd, BRUCHTEILE);
    const m = (SEK[gross] * z) / nn;
    const inKlein = String(m / SEK[klein]);
    const teil = nn === 2 ? 'eine halbe' : (z % 4 === 3 ? 'eine Dreiviertel' : 'eine Viertel');
    const erklaerung = `${x} ${gross} – das Komma bei der Zeit ist tückisch! ${nn === 2 ? `0,5 ${gross}` : `0,25 ${gross}`} ist ${nn === 2 ? 'die Hälfte' : 'ein Viertel'} von ${f} ${klein}.`;
    if (variante === 'komma') {
      return { ...basis, links: [[x, gross]], einheit: klein, loesung: inKlein, n: m, von: gross, nach: klein,
        fallen: [{ antwort: verschiebe(x, 2), text: erklaerung }], teil };
    }
    const falsch = `${Math.floor(Number(inKlein) / f)},${Number(inKlein) % f}`;
    return { ...basis, links: [[inKlein, klein]], einheit: gross, loesung: x, n: m, von: klein, nach: gross,
      fallen: [{ antwort: normZahl(falsch), text: `${inKlein} ${klein} sind ${Math.floor(Number(inKlein) / f) ? `${Math.floor(Number(inKlein) / f)} ${gross} ` : ''}${Number(inKlein) % f} ${klein} – aber ${Number(inKlein) % f} ${klein} sind nicht 0,${Number(inKlein) % f} ${gross}. ${hat}` }] };
  }

  // Stufe 3: zwei Schritte auf einmal
  const variante = wahl(rnd, ['hs', 'dmin', 'sh', 'dh', 'zehntel', 'hmin']);
  if (variante === 'hs') {
    const k = ganzZufall(rnd, 1, 3);
    return { ...basis, links: [[String(k), 'h']], einheit: 's', loesung: String(k * 3600), n: k * 3600, von: 'h', nach: 's', fallen: [] };
  }
  if (variante === 'dmin') {
    const k = ganzZufall(rnd, 1, 2);
    return { ...basis, links: [[String(k), 'd']], einheit: 'min', loesung: String(k * 1440), n: k * 86400, von: 'd', nach: 'min', fallen: [] };
  }
  if (variante === 'sh') {
    const k = ganzZufall(rnd, 1, 3);
    return { ...basis, links: [[String(k * 3600), 's']], einheit: 'h', loesung: String(k), n: k * 3600, von: 's', nach: 'h', fallen: [] };
  }
  if (variante === 'dh') {
    const a = ganzZufall(rnd, 1, 3);
    const b = ganzZufall(rnd, 1, 23);
    return { ...basis, links: [[String(a), 'd'], [String(b), 'h']], einheit: 'h', loesung: String(a * 24 + b), n: a * 86400 + b * 3600, von: 'd', nach: 'h',
      fallen: [{ antwort: `${a}${b}`, text: 'Ein Tag hat 24 h.' }] };
  }
  if (variante === 'zehntel') {
    const k = ganzZufall(rnd, 1, 9);
    return { ...basis, links: [[`0,${k}`, 'h']], einheit: 'min', loesung: String(k * 6), n: k * 360, von: 'h', nach: 'min',
      fallen: [{ antwort: String(k * 10), text: `0,1 h ist ein Zehntel von 60 min, also 6 min – nicht 10 min.` }] };
  }
  const [x, z, nn] = wahl(rnd, BRUCHTEILE);
  const m = (3600 * z) / nn;
  const a = Math.floor(m / 3600);
  const b = (m % 3600) / 60;
  const links = a ? [[String(a), 'h'], [String(b), 'min']] : [[String(b), 'min']];
  return { ...basis, links, einheit: 'h', loesung: x, n: m, von: 'min', nach: 'h',
    fallen: [{ antwort: normZahl(`${a},${b}`), text: `${b} min sind nicht 0,${b} h. ${b === 30 ? 'Eine halbe Stunde ist 0,5 h.' : `${b} min sind ${b === 15 ? 'eine Viertelstunde, also 0,25 h' : 'eine Dreiviertelstunde, also 0,75 h'}.`}` }] };
}

/**
 * Prüft eine Antwort im Kommakäfer oder Beet.
 * ergebnis: 'richtig' | 'falle' (typischer Fehler, mit text) | 'komma' (Ziffern stimmen, Komma nicht) | 'falsch' | 'leer'
 */
export function pruefe(a, eingabe) {
  const z = normZahl(eingabe);
  if (z === null) return { ergebnis: 'leer' };
  if (z === a.loesung) return { ergebnis: 'richtig' };
  const falle = (a.fallen || []).find((f) => f.antwort === z);
  if (falle) return { ergebnis: 'falle', text: falle.text };
  if (a.gid !== 'zeit' && a.art === 'umrechnen' && nurKommaFalsch(z, a.loesung)) return { ergebnis: 'komma' };
  return { ergebnis: 'falsch' };
}

// ---------- Einheitentafel ----------

/**
 * Was in der Einheitentafel steht, wenn der Käfer (das Komma) hinter der Einheit `bei` sitzt.
 * Liefert für jede Stelle der Tafel (von links nach rechts) die Ziffer oder '' (leer).
 * Stelle i zählt von rechts ab 0 (= kleinste Einheit).
 */
export function tafelZiffern(gid, n, bei) {
  const g = GROESSEN[gid];
  const breite = g.tafel.reduce((s, [, , b]) => s + b, 0);
  const pk = potenz(gid, bei);
  const ziffern = String(n);
  const hoechste = Math.max(ziffern.length - 1, pk);
  let niedrigste = ziffern.length - 1 - ziffern.replace(/0+$/, '').length + 1;
  if (n === 0) niedrigste = pk;
  niedrigste = Math.min(niedrigste, pk);
  const stellen = [];
  for (let i = breite - 1; i >= 0; i--) {
    stellen.push(i <= hoechste && i >= niedrigste ? String(Math.floor(n / 10 ** i) % 10) : '');
  }
  return stellen;
}

/** Die Spalten der Tafel: [{ einheit, stellen, auch }] */
export function tafelSpalten(gid) {
  const g = GROESSEN[gid];
  return g.tafel.map(([e, p, b]) => ({
    einheit: e,
    stellen: b,
    auch: Object.entries(g.auch).filter(([, q]) => q === p).map(([x]) => x),
  }));
}

// ---------- Platz 2: Beete vermessen ----------

const L = (e) => potenz('laenge', e);
const F = (e) => potenz('flaeche', e);

/** Eine Seite: n in mm, angezeigt in Einheit e */
function seite(n, e) { return { n, e, text: wertText(n, L(e)) }; }

/**
 * Beet-Aufgabe:
 *   frage: 'flaeche' | 'umfang' | 'seiteAusFlaeche' | 'seiteAusUmfang'
 *   a, b: Seiten { n (mm), e, text } – bei 'seite…' ist b gesucht
 *   gegeben: { text, e } – Fläche oder Umfang bei der Rückwärts-Aufgabe
 *   einheit, loesung, gitter (Kästchen zum Zählen, sonst null), fallen
 */
export function beetAufgabe(stufe, rnd = Math.random) {
  for (let i = 0; i < 500; i++) {
    const a = [einfachesBeet, groessesBeet, gemischtesBeet][stufe](rnd);
    if (a) return mitFallen({ art: 'beet', stufe, ...a });
  }
  throw new Error(`Kein Beet für Stufe ${stufe}`);
}

/** Wert n (kleinste Einheit) als Text, wenn er höchstens 3 Nachkommastellen hat. */
function ausGanz(n, p) {
  if (!Number.isSafeInteger(n)) return null;
  const t = wertText(n, p);
  return nachkomma(t) <= 3 ? t : null;
}

function einfachesBeet(rnd) {
  const e = rnd() < 0.75 ? 'm' : 'dm';
  const ef = `${e}²`;
  const x = ganzZufall(rnd, 2, 9);
  let y = ganzZufall(rnd, 2, 7);
  if (y === x) y = x > 2 ? x - 1 : 3;
  const a = seite(x * 10 ** L(e), e);
  const b = seite(y * 10 ** L(e), e);
  const frage = rnd() < 0.55 ? 'flaeche' : 'umfang';
  const einheit = frage === 'flaeche' ? ef : e;
  const loesung = frage === 'flaeche' ? String(x * y) : String(2 * (x + y));
  return { frage, a, b, einheit, loesung, gitter: { x, y, e }, fallen: beetFallenMm(a.n, b.n, frage, e, ef) };
}

function groessesBeet(rnd) {
  const variante = wahl(rnd, ['gross', 'gross', 'komma', 'seiteAusFlaeche', 'seiteAusUmfang']);
  const e = 'm';
  if (variante === 'gross' || variante === 'komma') {
    let x;
    let y;
    if (variante === 'gross') {
      x = ganzZufall(rnd, 6, 25);
      y = ganzZufall(rnd, 3, 15);
      if (x === y) return null;
    } else {
      x = wahl(rnd, [1.5, 2.5, 3.5, 4.5, 0.5]);
      y = wahl(rnd, [2, 4, 6, 8, 3, 5]);
    }
    const am = Math.round(x * 1000);
    const bm = Math.round(y * 1000);
    const frage = rnd() < 0.55 ? 'flaeche' : 'umfang';
    const fl = am * bm;
    const u = 2 * (am + bm);
    const loesung = frage === 'flaeche' ? ausGanz(fl, F('m²')) : ausGanz(u, L('m'));
    if (loesung === null || nachkomma(loesung) > 2) return null;
    const gitter = Number.isInteger(x) && x <= 15 && y <= 12 ? { x, y, e } : null;
    return {
      frage, a: seite(am, e), b: seite(bm, e), einheit: frage === 'flaeche' ? 'm²' : 'm', loesung, gitter,
      fallen: beetFallenMm(am, bm, frage, 'm', 'm²'),
    };
  }
  const x = ganzZufall(rnd, 3, 12);
  const y = ganzZufall(rnd, 2, 9);
  if (x === y) return null;
  const a = seite(x * 1000, e);
  const b = seite(y * 1000, e);
  if (variante === 'seiteAusFlaeche') {
    return {
      frage: variante, a, b, gegeben: { text: String(x * y), e: 'm²' }, einheit: 'm', loesung: String(y), gitter: x <= 12 ? { x, y, e } : null,
      fallen: [{ antwort: String(x * y - x), text: `Die Fläche ist ${x * y} m² – das sind Reihen mal ${x}. Welche Zahl mal ${x} ergibt ${x * y}?` }],
    };
  }
  return {
    frage: variante, a, b, gegeben: { text: String(2 * (x + y)), e: 'm' }, einheit: 'm', loesung: String(y), gitter: null,
    fallen: [
      { antwort: String(2 * (x + y) - x), text: `Der Zaun hat vier Seiten: zweimal ${x} m und zweimal die gesuchte Seite.` },
      { antwort: String(2 * (x + y) - 2 * x), text: `Zweimal ${x} m sind schon abgezogen – der Rest gehört zu zwei Seiten. Teil ihn noch durch 2.` },
    ],
  };
}

function beetFallenMm(am, bm, frage, e, ef) {
  const fallen = [];
  const add = (n, p, text) => {
    const t = ausGanz(n, p);
    if (t !== null) fallen.push({ antwort: normZahl(t), text });
  };
  if (frage === 'flaeche') {
    add(2 * (am + bm), L(e), 'Das ist der Zaun rundherum – der Umfang. Gefragt ist die Fläche: Reihen mal Platten pro Reihe.');
    add(am + bm, L(e), 'Für die Fläche wird nicht addiert, sondern malgenommen: Länge mal Breite.');
  } else {
    add(am * bm, F(ef), 'Das ist die Fläche. Gefragt ist der Zaun einmal rundherum.');
    add(am + bm, L(e), 'Das ist nur der halbe Zaun – ein Beet hat vier Seiten.');
  }
  return fallen;
}

function gemischtesBeet(rnd) {
  const variante = wahl(rnd, ['gemischt', 'gemischt', 'parzelle', 'umfangGemischt']);
  if (variante === 'parzelle') {
    const x = 5 * ganzZufall(rnd, 2, 8);
    const y = 5 * ganzZufall(rnd, 2, 6);
    const fl = x * y;
    if (fl % 100 !== 0 || x === y) return null;
    return {
      frage: 'flaeche', a: seite(x * 1000, 'm'), b: seite(y * 1000, 'm'), einheit: 'a', loesung: String(fl / 100), gitter: null, parzelle: true,
      fallen: [{ antwort: String(fl), text: `${fl} m² stimmt – aber gefragt ist die Fläche in Ar. 1 a = 100 m² (10 m mal 10 m).` },
        { antwort: String(fl / 10), text: '1 a sind 100 m², nicht 10 m².' }],
    };
  }
  // Eine Seite in m, die andere in dm oder cm
  const x = ganzZufall(rnd, 1, 6);
  const e2 = wahl(rnd, ['dm', 'cm']);
  const yMm = e2 === 'dm' ? ganzZufall(rnd, 2, 9) * 100 : wahl(rnd, [20, 25, 40, 50, 60, 75, 80]) * 10;
  const a = seite(x * 1000, 'm');
  const b = seite(yMm, e2);
  const naiv = (op) => normZahl(String(op(x, Number(b.text))));
  if (variante === 'umfangGemischt') {
    const einheit = wahl(rnd, ['m', e2]);
    const loesung = ausGanz(2 * (x * 1000 + yMm), L(einheit));
    if (loesung === null || nachkomma(loesung) > 2) return null;
    return {
      frage: 'umfang', a, b, einheit, loesung, gitter: null, gemischt: true,
      fallen: [{ antwort: naiv((p, q) => 2 * (p + q)), text: `Erst beide Seiten in dieselbe Einheit umrechnen: ${x} m = ${wertText(x * 1000, L(e2))} ${e2}.` },
        ...beetFallenMm(x * 1000, yMm, 'umfang', einheit, `${einheit}²`)],
    };
  }
  const einheit = wahl(rnd, ['m²', 'dm²', ...(e2 === 'cm' ? ['dm²'] : [])]);
  const loesung = ausGanz(x * 1000 * yMm, F(einheit));
  if (loesung === null || nachkomma(loesung) > 2 || vorkomma(loesung) > 5) return null;
  return {
    frage: 'flaeche', a, b, einheit, loesung, gitter: null, gemischt: true,
    fallen: [{ antwort: naiv((p, q) => p * q), text: `Erst beide Seiten in dieselbe Einheit umrechnen: ${x} m = ${wertText(x * 1000, L(e2))} ${e2}.` },
      ...beetFallenMm(x * 1000, yMm, 'flaeche', einheit.replace('²', ''), einheit)],
  };
}

// ---------- Platz 3: Erntewaage (vergleichen und ordnen) ----------

/**
 * Alle sinnvollen Schreibweisen eines Werts: [[[zahl, einheit], …], …]
 * z. B. 1 200 g → [[['1,2', 'kg']], [['1200', 'g']], [['1', 'kg'], ['200', 'g']]]
 */
export function schreibweisen(gid, n, { gemischt = true } = {}) {
  const g = GROESSEN[gid];
  const alle = [];
  if (g.zeit) {
    for (const [e, s] of g.einheiten) {
      if (n % s === 0 && n / s <= (e === 's' ? 300 : 600)) alle.push([[String(n / s), e]]);
      else if ((n * 4) % s === 0 && n < s * 10 && n > s / 5) alle.push([[wertText((n * 100) / s, 2), e]]);
    }
    if (gemischt) {
      for (const [gross, klein] of ZEIT_PAARE) {
        const sg = SEK[gross];
        const sk = SEK[klein];
        if (n > sg && n % sg !== 0 && n % sk === 0 && n / sg < 10) alle.push([[String(Math.floor(n / sg)), gross], [String((n % sg) / sk), klein]]);
      }
    }
    return alle;
  }
  const einheiten = [...g.tafel.map(([e]) => e), ...Object.keys(g.auch)];
  for (const e of einheiten) {
    const t = wertText(n, potenz(gid, e));
    if (passt(t) && !/^0,0/.test(t)) alle.push([[t, e]]);
  }
  if (gemischt) {
    for (let i = 0; i < g.tafel.length - 1; i++) {
      const [gross, pg] = g.tafel[i];
      const [klein, pk] = g.tafel[i + 1];
      const a = Math.floor(n / 10 ** pg);
      const rest = n - a * 10 ** pg;
      if (a > 0 && a < 100 && rest > 0 && rest % 10 ** pk === 0) alle.push([[String(a), gross], [String(rest / 10 ** pk), klein]]);
    }
  }
  return alle;
}

export const mengeText = (teile) => teile.map(([z, e]) => `${z} ${e}`).join(' ');

/** Eine Einheit, in der beide Werte gut lesbar sind – zum Vergleichen am Ende. */
export function gemeinsameEinheit(gid, werte) {
  if (GROESSEN[gid].zeit) {
    return GROESSEN[gid].einheiten.find(([, s]) => werte.every((n) => n % s === 0))[0];
  }
  const kandidaten = schreibweisen(gid, werte[0], { gemischt: false }).map((s) => s[0][1]);
  const gut = kandidaten.filter((e) => werte.every((n) => schreibweisen(gid, n, { gemischt: false }).some((s) => s[0][1] === e)));
  const ganz = gut.filter((e) => werte.every((n) => n % (GROESSEN[gid].zeit ? potenz(gid, e) : 10 ** potenz(gid, e)) === 0));
  return (ganz.length ? ganz[0] : gut.at(-1)) || null;
}

function startWert(gid, rnd) {
  if (gid === 'zeit') {
    const [gross, klein] = wahl(rnd, [['h', 'min'], ['h', 'min'], ['min', 's'], ['d', 'h']]);
    const quant = { min: 300, s: 5, h: 3600 }[klein];
    return { n: ganzZufall(rnd, 1, 2) * SEK[gross] + quant * ganzZufall(rnd, 0, Math.floor(SEK[gross] / quant) - 1), quant };
  }
  const g = GROESSEN[gid];
  const i = ganzZufall(rnd, 0, g.tafel.length - 2);
  const pg = g.tafel[i][1];
  const pk = g.tafel[i + 1][1];
  return { n: schoeneZiffern(rnd, ganzZufall(rnd, 1, 2)) * 10 ** ganzZufall(rnd, pk, pg), quant: 10 ** pk };
}

/** Wähle eine Schreibweise – möglichst eine andere Einheit als `nicht`. */
function eineSchreibweise(gid, n, rnd, { nicht = [], gemischt = true, ohneKomma = false } = {}) {
  let alle = schreibweisen(gid, n, { gemischt });
  if (ohneKomma) alle = alle.filter((s) => s.every(([z]) => !z.includes(',')));
  const anders = alle.filter((s) => !nicht.includes(s.at(-1)[1]));
  const liste = anders.length ? anders : alle;
  return liste.length ? wahl(rnd, liste) : null;
}

/**
 * Zwei Körbe auf der Waage. loesung: 'links' | 'rechts' | 'gleich'
 * Stufe 1: deutlich verschieden, oft mit der Falle „größere Zahl, aber kleinere Einheit“.
 * Stufe 2: knapp, mit Kommazahlen und auch mal gleich schwer.
 */
export function waageAufgabe(gid, stufe, rnd = Math.random) {
  for (let i = 0; i < 500; i++) {
    const a = stufe === 2 ? reiheAufgabe(gid, rnd) : zweiKoerbe(gid, stufe, rnd);
    if (a) return { gid, stufe, ...a };
  }
  throw new Error(`Keine Waage für ${gid}, Stufe ${stufe}`);
}

function zweiKoerbe(gid, stufe, rnd) {
  const { n } = startWert(gid, rnd);
  const faktoren = stufe === 0 ? [2, 3, 0.5, 0.25, 4] : [1, 1, 10, 0.1, 1.1, 0.9, 1.2, 0.8, 100, 0.01];
  const m = Math.round(n * wahl(rnd, faktoren));
  if (m <= 0 || (stufe === 0 && m === n)) return null;
  const sa = eineSchreibweise(gid, n, rnd, { gemischt: stufe > 0 || gid === 'zeit', ohneKomma: stufe === 0 });
  if (!sa) return null;
  const sb = eineSchreibweise(gid, m, rnd, { nicht: sa.map(([, e]) => e), gemischt: stufe > 0, ohneKomma: stufe === 0 });
  if (!sb || sb.at(-1)[1] === sa.at(-1)[1]) return null;
  if (stufe === 0 && gid !== 'zeit') {
    // Die Falle: Die kleinere Menge hat die größere Zahl
    const zahl = (s) => Number(s[0][0].replace(',', '.'));
    if ((n > m) === (zahl(sa) > zahl(sb))) return null;
  }
  const [links, rechts] = rnd() < 0.5 ? [[n, sa], [m, sb]] : [[m, sb], [n, sa]];
  return {
    art: 'waage',
    koerbe: [{ n: links[0], teile: links[1] }, { n: rechts[0], teile: rechts[1] }],
    loesung: links[0] === rechts[0] ? 'gleich' : (links[0] > rechts[0] ? 'links' : 'rechts'),
    einheit: gemeinsameEinheit(gid, [links[0], rechts[0]]),
  };
}

function reiheAufgabe(gid, rnd) {
  const { n } = startWert(gid, rnd);
  const faktoren = mische([1, 10, 0.1, 2, 0.5, 1.5, 5, 0.2, 1.2, 0.8], rnd);
  const werte = [...new Set(faktoren.map((f) => Math.round(n * f)))].filter((m) => m > 0).slice(0, 4);
  if (werte.length < 4) return null;
  const benutzt = [];
  const kisten = [];
  for (const m of werte) {
    const s = eineSchreibweise(gid, m, rnd, { nicht: benutzt });
    if (!s) return null;
    benutzt.push(s.at(-1)[1]);
    kisten.push({ n: m, teile: s });
  }
  if (new Set(kisten.map((k) => mengeText(k.teile))).size < 4) return null;
  return { art: 'reihe', kisten, einheit: gemeinsameEinheit(gid, werte) };
}

/** Welche Kiste ist die kleinste von denen, die noch nicht im Regal stehen? */
export function kleinsteOffen(kisten, fertig) {
  let best = -1;
  kisten.forEach((k, i) => {
    if (!fertig.has(i) && (best < 0 || k.n < kisten[best].n)) best = i;
  });
  return best;
}

// ---------- Plätze ----------

export const PLAETZE = {
  kaefer: {
    titel: 'Kommakäfer',
    text: 'Umrechnen mit der Einheitentafel. Der Marienkäfer sitzt auf dem Komma und krabbelt in die neue Einheit.',
    runde: 8,
    mitGroessen: true,
    stufen: [
      { name: 'Ganze Zahlen', beschreibung: 'Nachbar-Einheiten, z. B. 4 m² = 400 dm²' },
      { name: 'Mit Komma', beschreibung: 'z. B. 0,45 kg = 450 g oder 2500 m² = 0,25 ha' },
      { name: 'Gemischt', beschreibung: 'z. B. 3 m² 5 dm² = 3,05 m² oder 2 h 15 min' },
    ],
  },
  beete: {
    titel: 'Beete vermessen',
    text: 'Wie groß ist das Beet, und wie lang wird der Zaun? Fläche und Umfang von Rechtecken.',
    runde: 6,
    mitGroessen: false,
    stufen: [
      { name: 'Platten zählen', beschreibung: 'Kleine Beete, jede Platte ist 1 m²' },
      { name: 'Ohne Zählen', beschreibung: 'Große Beete, Kommazahlen, fehlende Seite finden' },
      { name: 'Verschiedene Einheiten', beschreibung: 'Seiten in m und cm, Gärten in Ar' },
    ],
  },
  waage: {
    titel: 'Erntewaage',
    text: 'Was ist mehr? Die Waage kippt zur größeren Menge. Erst vergleichen, dann der Größe nach ordnen.',
    runde: 8,
    mitGroessen: true,
    stufen: [
      { name: 'Deutlich', beschreibung: 'z. B. 3 kg oder 800 g?' },
      { name: 'Knapp', beschreibung: 'Kommazahlen, manchmal gleich schwer' },
      { name: 'Ins Regal', beschreibung: 'Vier Kisten der Größe nach ordnen' },
    ],
  },
};

/** Die nächste Aufgabe für einen Platz. groessen: erlaubte Größen (für Kommakäfer und Waage). */
export function aufgabe(platz, stufe, groessen = GROESSEN_IDS, rnd = Math.random) {
  if (platz === 'beete') return beetAufgabe(stufe, rnd);
  const gid = wahl(rnd, groessen.length ? groessen : GROESSEN_IDS);
  if (platz === 'kaefer') return umrechnenAufgabe(gid, stufe, rnd);
  return waageAufgabe(gid, stufe, rnd);
}
