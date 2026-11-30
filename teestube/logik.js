// Teestube: Vokabeln prüfen, Rechtschreibfehler sichtbar machen, Karteikasten – ohne Bildschirm, testbar.

// ---------- Einlesen ----------

const liste = (x) => (Array.isArray(x) ? x : String(x ?? '').split(';')).map((s) => s.trim()).filter(Boolean);

/** Macht aus einem Eintrag der Inhaltsdatei eine Vokabel. */
export function leseVokabel(roh, einheit = '') {
  const en = liste(roh.en);
  const de = liste(roh.de);
  return {
    id: `${einheit}:${en[0]}`,
    einheit,
    en,
    de,
    satz: roh.satz || null,
    hinweis: roh.hinweis || null,
  };
}

/** Lückensatz „We {go} to school.“ → { vorher, wort, nachher } */
export function lueckensatz(satz) {
  const m = /^(.*?)\{([^}]+)\}(.*)$/.exec(satz || '');
  return m ? { vorher: m[1], wort: m[2], nachher: m[3] } : null;
}
export const ganzerSatz = (satz) => satz.replace(/[{}]/g, '');

// ---------- Vergleichen ----------

/** Typografische Kleinigkeiten angleichen (iPad macht aus ' gern ’). */
export function normalisiere(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/[’‘`´]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\s*([/,])\s*/g, '$1 ')
    .replace(/[.!?]+$/, '')
    .trim();
}

/** Klammern sind freiwillig: „(sich) treffen“ gilt als „sich treffen“ und „treffen“. */
function mitOhneKlammern(s) {
  if (!/\(.*\)/.test(s)) return [s];
  const mit = s.replace(/[()]/g, '');
  const ohne = s.replace(/\s*\([^)]*\)\s*/g, ' ');
  return [mit, ohne].map(normalisiere);
}

const ARTIKEL = /^(der|die|das|ein|eine|einen|dem|den)\s+/i;

/** Alle Schreibweisen, die als richtig gelten. */
export function varianten(loesungen, sprache) {
  const alle = new Set();
  for (const l of loesungen) {
    for (const v of mitOhneKlammern(normalisiere(l))) {
      alle.add(v);
      if (sprache === 'de' && ARTIKEL.test(v)) alle.add(v.replace(ARTIKEL, ''));
    }
  }
  return [...alle];
}

export function abstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d;
}

/**
 * Buchstabe für Buchstabe: was stimmt, was ist falsch, was fehlt, was ist zu viel.
 * Liefert [{ art: 'gleich'|'falsch'|'fehlt'|'zuviel', ist, soll }]
 */
export function vergleich(eingabe, ziel) {
  const a = [...eingabe];
  const b = [...ziel];
  const d = abstand(a.map((x) => x.toLowerCase()), b.map((x) => x.toLowerCase()));
  const teile = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    const gleich = i > 0 && j > 0 && a[i - 1].toLowerCase() === b[j - 1].toLowerCase();
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (gleich ? 0 : 1)) {
      const art = !gleich ? 'falsch' : (a[i - 1] === b[j - 1] ? 'gleich' : 'falsch');
      teile.unshift({ art, ist: a[i - 1], soll: b[j - 1] });
      i--; j--;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) {
      teile.unshift({ art: 'fehlt', ist: '', soll: b[j - 1] });
      j--;
    } else {
      teile.unshift({ art: 'zuviel', ist: a[i - 1], soll: '' });
      i--;
    }
  }
  return teile;
}

/**
 * Prüft eine Antwort.
 * ergebnis: 'richtig' | 'fast' (kleiner Rechtschreibfehler oder Groß/klein) | 'falsch'
 * Außerdem: ziel (die nächstliegende richtige Schreibweise) und notiz (z. B. 'ohneTo').
 */
export function pruefe(eingabe, loesungen, sprache = 'en') {
  const e = normalisiere(eingabe);
  const alle = varianten(loesungen, sprache);
  if (!e) return { ergebnis: 'falsch', ziel: alle[0], notiz: 'leer' };

  if (alle.includes(e)) return { ergebnis: 'richtig', ziel: e };
  // Großer Anfangsbuchstabe, wo keiner hin muss: in Ordnung
  const kleinAnfang = e[0].toLowerCase() + e.slice(1);
  if (alle.includes(kleinAnfang)) return { ergebnis: 'richtig', ziel: kleinAnfang };
  if (sprache === 'en') {
    const mitTo = alle.find((v) => v.startsWith('to ') && v.slice(3) === e);
    if (mitTo) return { ergebnis: 'richtig', ziel: mitTo, notiz: 'ohneTo' };
  }
  if (sprache === 'en') {
    // Unregelmäßige Verben: „to lend, lent“ – nur „to lend“ zählt auch, mit Erinnerung an die Form
    for (const v of alle.filter((x) => x.includes(', '))) {
      const kurz = v.split(', ')[0];
      if ([e, kleinAnfang, `to ${e}`].includes(kurz)) return { ergebnis: 'richtig', ziel: v, notiz: 'form' };
    }
  }
  if (sprache === 'de') {
    // Bei deutschen Nomen ist die Großschreibung egal genug, um nicht zu stören
    const gleichOhneGross = alle.find((v) => v.toLowerCase() === e.toLowerCase());
    if (gleichOhneGross) return { ergebnis: 'richtig', ziel: gleichOhneGross };
  }

  const gross = alle.find((v) => v.toLowerCase() === e.toLowerCase());
  if (gross) return { ergebnis: 'fast', ziel: gross, notiz: 'gross' };

  let bester = alle[0];
  let bestAbstand = Infinity;
  let vergleichsLaenge = [...bester].length;
  for (const v of alle) {
    // Bei „to lend, lent“ auch mit der Grundform „to lend“ vergleichen
    for (const form of new Set([v, v.split(', ')[0]])) {
      const wert = abstand([...e.toLowerCase()], [...form.toLowerCase()]).at(-1).at(-1);
      if (wert < bestAbstand) { bestAbstand = wert; bester = v; vergleichsLaenge = [...form].length; }
    }
  }
  const erlaubt = Math.max(1, Math.floor(vergleichsLaenge / 4));
  return { ergebnis: bestAbstand <= erlaubt ? 'fast' : 'falsch', ziel: bester };
}

// ---------- Abfragearten ----------

export const ARTEN = {
  deEn: { titel: 'Deutsch → Englisch', text: 'Das deutsche Wort steht da, du schreibst das englische.' },
  enDe: { titel: 'Englisch → Deutsch', text: 'Das englische Wort steht da, du schreibst, was es heißt.' },
  luecke: { titel: 'Lückensätze', text: 'Schreib das passende Wort in die Lücke.' },
  test: { titel: 'Probetest', text: 'Alles gemischt – wie im echten Test.' },
};

/** Welche Abfrage eine Vokabel bekommt. Für Lückensätze braucht sie einen Satz. */
export function abfrage(vokabel, art, rnd = Math.random) {
  if (art === 'test') {
    const moeglich = ['deEn', 'deEn', 'enDe', ...(vokabel.satz ? ['luecke'] : [])];
    return abfrage(vokabel, moeglich[Math.floor(rnd() * moeglich.length)], rnd);
  }
  if (art === 'luecke') {
    const l = lueckensatz(vokabel.satz);
    return { art, vokabel, frage: vokabel.de.join('; '), luecke: l, loesungen: [l.wort], sprache: 'en' };
  }
  if (art === 'enDe') return { art, vokabel, frage: vokabel.en.join(' / '), loesungen: vokabel.de, sprache: 'de' };
  return { art: 'deEn', vokabel, frage: vokabel.de.join('; '), loesungen: vokabel.en, sprache: 'en' };
}

export const passtZuArt = (vokabel, art) => art !== 'luecke' || Boolean(lueckensatz(vokabel.satz));

// ---------- Karteikasten ----------

export const FAECHER = 5; // 0 = neu/wackelig … 4 = sitzt

/** Schlüssel im Karteikasten: Lückensätze zählen wie Deutsch → Englisch. */
export const kastenSchluessel = (vokabel, art) => `${art === 'enDe' ? 'enDe' : 'deEn'}|${vokabel.id}`;

/**
 * Wählt die Vokabeln für eine Runde: Neue und wackelige zuerst, etwas Zufall,
 * gerade gespielte nicht sofort wieder.
 */
export function waehleRunde(vokabeln, kasten, art, anzahl = 12, rnd = Math.random) {
  const passend = vokabeln.filter((v) => passtZuArt(v, art));
  return passend
    .map((v) => {
      const k = kasten[kastenSchluessel(v, art)] || { fach: 0, zuletzt: 0 };
      return { v, wert: k.fach * 3 + (k.zuletzt || 0) / 1e13 + rnd() * 2.5 };
    })
    .sort((a, b) => a.wert - b.wert)
    .slice(0, anzahl)
    .map((x) => x.v);
}

/** Nach dem ersten Versuch einer Runde: richtig → ein Fach weiter, sonst zurück auf 0. */
export function sortiereEin(eintrag = { fach: 0 }, aufAnhieb, jetzt = Date.now()) {
  return { fach: aufAnhieb ? Math.min(FAECHER - 1, (eintrag.fach || 0) + 1) : 0, zuletzt: jetzt };
}

/** Eine Karte kommt ein paar Plätze später noch einmal dran. */
export function wiederEinreihen(stapel, karte, abstand = 3) {
  const neu = [...stapel];
  neu.splice(Math.min(abstand, neu.length), 0, karte);
  return neu;
}
