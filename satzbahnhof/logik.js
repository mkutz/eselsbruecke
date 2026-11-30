// Reine Spiellogik des Satzbahnhofs – ohne Bildschirm, damit sie testbar ist.

export const WORTARTEN = {
  N: { name: 'Nomen', mit: 'ein Nomen', farbe: '#4f86c6',
    probe: 'Kannst du „der“, „die“ oder „das“ davorsetzen? Nomen schreibt man groß.' },
  V: { name: 'Verb', mit: 'ein Verb', farbe: '#d65a50',
    probe: 'Kannst du es mit „ich“, „du“, „er“ verändern? (ich spiele, du spielst, er spielt)' },
  Adj: { name: 'Adjektiv', mit: 'ein Adjektiv', farbe: '#4e9e57',
    probe: 'Kannst du es steigern (schnell – schneller – am schnellsten) oder zwischen „das“ und ein Nomen setzen?' },
  Art: { name: 'Artikel', mit: 'ein Artikel', farbe: '#8c7fd0',
    probe: 'Ist es ein Begleiter, der direkt vor einem Nomen steht? (der, die, das, ein, eine …)' },
  Pron: { name: 'Pronomen', mit: 'ein Pronomen', farbe: '#e09a2d',
    probe: 'Steht es für ein Nomen (er, sie, ihm …) oder zeigt es, wem etwas gehört (mein, ihre, seine …)?' },
  Präp: { name: 'Präpo\u00ADsition', mit: 'eine Präposition', farbe: '#9a7650',
    probe: 'Zeigt es ein Verhältnis an – wo, wohin, wann oder warum? (auf, unter, nach, wegen, im …)' },
  Konj: { name: 'Konjunk\u00ADtion', mit: 'eine Konjunktion', farbe: '#cf72a8',
    probe: 'Verbindet es Wörter oder Sätze miteinander? (und, oder, aber, weil …)' },
  Adv: { name: 'Adverb', mit: 'ein Adverb', farbe: '#2f9c95',
    probe: 'Sagt es, wann, wo oder wie etwas passiert – und bleibt dabei immer gleich? (heute, abends, dort …)' },
};

export const WORTART_STUFEN = [
  { name: 'Stufe 1', beschreibung: 'Nomen, Verben, Adjektive', arten: ['N', 'V', 'Adj'] },
  { name: 'Stufe 2', beschreibung: '+ Artikel und Pronomen', arten: ['N', 'V', 'Adj', 'Art', 'Pron'], neu: ['Art', 'Pron'] },
  { name: 'Stufe 3', beschreibung: '+ Präpositionen, Konjunktionen, Adverbien', arten: ['N', 'V', 'Adj', 'Art', 'Pron', 'Präp', 'Konj', 'Adv'], neu: ['Präp', 'Konj', 'Adv'] },
];

export const SATZGLIEDER = {
  Subjekt: { name: 'Subjekt', frage: 'Wer oder was?', farbe: '#e8c547', text: '#3d3412' },
  Prädikat: { name: 'Prädikat', frage: 'Was tut …?', farbe: '#d65a50' },
  Akkusativobjekt: { name: 'Akkusativobjekt', frage: 'Wen oder was?', farbe: '#4f86c6' },
  Dativobjekt: { name: 'Dativobjekt', frage: 'Wem?', farbe: '#7a62c4' },
  Zeit: { name: 'adverbiale Bestimmung der Zeit', kurz: 'Adv. Best. der Zeit', frage: 'Wann?', farbe: '#2f9c95' },
  Ort: { name: 'adverbiale Bestimmung des Ortes', kurz: 'Adv. Best. des Ortes', frage: 'Wo? Wohin?', farbe: '#4e9e57' },
  ArtUndWeise: { name: 'adverbiale Bestimmung der Art und Weise', kurz: 'Adv. Best. der Art', frage: 'Wie?', farbe: '#e0823a' },
  Grund: { name: 'adverbiale Bestimmung des Grundes', kurz: 'Adv. Best. des Grundes', frage: 'Warum?', farbe: '#9a7650' },
};

export const SATZGLIED_STUFEN = [
  { name: 'Stufe 1', beschreibung: 'Subjekt, Prädikat, Objekte', rollen: ['Subjekt', 'Prädikat', 'Akkusativobjekt', 'Dativobjekt'] },
  { name: 'Stufe 2', beschreibung: '+ Adverbiale Bestimmungen', rollen: Object.keys(SATZGLIEDER) },
];

// ---------- Sätze einlesen ----------

/**
 * Wandelt einen Satz aus den Inhaltsdateien in ein Arbeitsmodell um.
 * Format eines Wortes: "Text/Wortart", z. B. "Hund/N".
 */
export function leseSatz(roh, quelle = '') {
  let idx = 0;
  const glieder = roh.glieder.map((g, gi) => ({
    rolle: g.rolle,
    frage: g.frage,
    frageVerb: g.frageVerb,
    woerter: g.woerter.map((w) => {
      const trenner = w.lastIndexOf('/');
      return { text: w.slice(0, trenner), wa: w.slice(trenner + 1), idx: idx++, glied: gi };
    }),
  }));
  const woerter = glieder.flatMap((g) => g.woerter);
  const zeichen = roh.zeichen ?? '.';
  const satz = { glieder, woerter, zeichen, quelle, nur: roh.nur };
  satz.text = satzText(glieder.map((g) => g.woerter), zeichen);
  satz.id = satz.text;
  return satz;
}

/** Schreibweise eines Wortes je nachdem, ob es am Satzanfang steht. */
export function wortform(wort, amAnfang) {
  const t = wort.text;
  if (amAnfang) return t[0].toUpperCase() + t.slice(1);
  if (wort.idx === 0 && wort.wa !== 'N') return t[0].toLowerCase() + t.slice(1);
  return t;
}

/** Text aus einer Liste von Wortgruppen (in der gewünschten Reihenfolge). */
export function satzText(gruppen, zeichen = '.') {
  return gruppen.flat().map((w, i) => wortform(w, i === 0)).join(' ') + zeichen;
}

// ---------- Wortarten ----------

export function passtWortart(wort, wahl) {
  return wort.wa === wahl;
}

// ---------- Satzglieder: Koppeln und Umstellprobe ----------

/** Teile (Listen von Wortnummern) aus den Kupplungen zwischen den Wörtern. */
export function teileAusKupplungen(anzahl, gekoppelt) {
  const teile = [[0]];
  for (let i = 1; i < anzahl; i++) {
    if (gekoppelt[i - 1]) teile.at(-1).push(i);
    else teile.push([i]);
  }
  return teile;
}

export function richtigeTeile(satz) {
  return satz.glieder.map((g) => g.woerter.map((w) => w.idx));
}

const gleich = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Prüft, ob die gekoppelten Teile den Satzgliedern entsprechen.
 * Je Teil: null (passt), 'zu-kurz' (gehört mit Nachbarn zusammen),
 * 'zu-lang' (enthält mehrere Satzglieder) oder 'prädikat' (Verb mit anderem gekoppelt).
 */
export function pruefeTeile(satz, teile) {
  const richtig = richtigeTeile(satz);
  const praedikat = satz.glieder.findIndex((g) => g.rolle === 'Prädikat');
  const probleme = teile.map((t) => {
    if (richtig.some((r) => gleich(r, t))) return null;
    const glieder = new Set(t.map((i) => satz.woerter[i].glied));
    if (glieder.size > 1) return glieder.has(praedikat) ? 'prädikat' : 'zu-lang';
    return 'zu-kurz';
  });
  return { ok: probleme.every((p) => p === null), probleme };
}

/**
 * Umstellprobe: Jeder Teil (außer dem Verb-Teil und dem ersten) wandert einmal
 * an den Satzanfang, das Verb bleibt an zweiter Stelle.
 * Liefert höchstens `max` Umstellungen; die „schiefen“ zuerst, damit man hört, was nicht passt.
 */
export function umstellungen(satz, teile, max = 3) {
  const verbWort = satz.glieder.find((g) => g.rolle === 'Prädikat').woerter[0].idx;
  const vi = teile.findIndex((t) => t.includes(verbWort));
  const richtig = richtigeTeile(satz);
  const verbTeilPasst = richtig.some((r) => gleich(r, teile[vi]));

  const alle = [];
  teile.forEach((t, ti) => {
    if (ti === vi || ti === 0) return;
    const ordnung = [ti, vi, ...teile.map((_, k) => k).filter((k) => k !== ti && k !== vi)];
    alle.push({
      ordnung,
      text: satzText(ordnung.map((k) => teile[k].map((i) => satz.woerter[i])), satz.zeichen),
      gueltig: verbTeilPasst && richtig.some((r) => gleich(r, t)),
    });
  });

  const schief = alle.filter((u) => !u.gueltig);
  const gut = alle.filter((u) => u.gueltig);
  const auswahl = [...schief.slice(0, max), ...gut].slice(0, max);
  return auswahl.sort((a, b) => a.ordnung[0] - b.ordnung[0]);
}

// ---------- Satzglieder: Frageprobe ----------

function fragewort(rolle, ziel) {
  switch (rolle) {
    case 'Subjekt': return 'Wer oder was';
    case 'Akkusativobjekt': return 'Wen oder was';
    case 'Dativobjekt': return 'Wem';
    case 'Zeit': return 'Wann';
    case 'Ort': return (ziel.rolle === 'Ort' && ziel.frage) || 'Wo';
    case 'ArtUndWeise': return 'Wie';
    case 'Grund': return 'Warum';
    default: return 'Was';
  }
}

/**
 * Baut die Frage, die man an ein Satzglied stellt, z. B.
 * „Wo schläft der alte Hund?“ – Antwort „unter dem Tisch“.
 * Passt die Antwort nicht zur Frage, hört man das.
 */
export function frageprobe(satz, zielIndex, rolle) {
  const praedikat = satz.glieder.find((g) => g.rolle === 'Prädikat');
  const ziel = satz.glieder[zielIndex];
  const rest = satz.glieder
    .filter((g, i) => i !== zielIndex && g !== praedikat)
    .flatMap((g) => g.woerter)
    .map((w) => wortform(w, false))
    .join(' ');

  let anfang;
  if (rolle === 'Prädikat') {
    anfang = praedikat.frageVerb ? 'Was tun' : 'Was tut';
  } else {
    const verb = (rolle === 'Subjekt' && praedikat.frageVerb)
      || praedikat.woerter.map((w) => wortform(w, false)).join(' ');
    anfang = `${fragewort(rolle, ziel)} ${verb}`;
  }

  return {
    frage: `${anfang}${rest ? ` ${rest}` : ''}?`,
    antwort: ziel.woerter.map((w) => wortform(w, false)).join(' '),
    richtig: ziel.rolle === rolle,
  };
}

// ---------- Auswahl der Sätze ----------

/** Passt ein Satz zur gewählten Stufe? */
export function passtZurStufe(satz, spiel, stufe) {
  // Auf Gleis 1 kommen nur Sätze, in denen die Wortarten dieser Stufe auch vorkommen.
  if (spiel === 'wortarten') return satz.woerter.some((w) => (stufe.neu || stufe.arten).includes(w.wa));
  if (satz.nur && satz.nur !== 'satzglieder') return false;
  return satz.glieder.every((g) => stufe.rollen.includes(g.rolle));
}

/**
 * Wählt den nächsten Satz: Noch nie gesehene und schwierige Sätze kommen öfter,
 * gerade gespielte nicht sofort wieder.
 */
export function naechsterSatz(saetze, statistik = {}, zuletzt = [], zufall = Math.random) {
  const frei = saetze.filter((s) => !zuletzt.includes(s.id));
  const auswahl = frei.length ? frei : saetze;
  const wertung = (s) => {
    const st = statistik[s.id] || { gut: 0, fehler: 0 };
    return st.gut * 2 - st.fehler + zufall() * 2.5;
  };
  return auswahl
    .map((s) => ({ s, w: wertung(s) }))
    .sort((a, b) => a.w - b.w)[0].s;
}
