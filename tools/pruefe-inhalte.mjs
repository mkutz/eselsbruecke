// Prüft alle Inhaltsdateien: gültige Wortarten und Satzglieder, genau ein Prädikat usw.
// Aufruf: node tools/pruefe-inhalte.mjs

import { readFileSync } from 'node:fs';
import { WORTARTEN, SATZGLIEDER, leseSatz } from '../satzbahnhof/logik.js';
import { leseVokabel, lueckensatz } from '../teestube/logik.js';

const ordner = new URL('../inhalte/deutsch/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', ordner)));
let fehler = 0;
const melde = (datei, nr, text) => { fehler++; console.error(`✗ ${datei}, Satz ${nr}: ${text}`); };

for (const datei of index.dateien) {
  const daten = JSON.parse(readFileSync(new URL(datei, ordner)));
  if (!daten.titel) melde(datei, '-', 'Titel fehlt');
  const gesehen = new Set();
  daten.saetze.forEach((roh, i) => {
    const nr = i + 1;
    const satz = leseSatz(roh);
    if (gesehen.has(satz.id)) melde(datei, nr, `doppelt: ${satz.text}`);
    gesehen.add(satz.id);
    for (const w of satz.woerter) {
      if (!WORTARTEN[w.wa]) melde(datei, nr, `unbekannte Wortart „${w.wa}“ bei „${w.text}“`);
      if (!w.text) melde(datei, nr, 'leeres Wort');
    }
    for (const g of satz.glieder) {
      if (!SATZGLIEDER[g.rolle]) melde(datei, nr, `unbekanntes Satzglied „${g.rolle}“`);
    }
    const praedikate = satz.glieder.filter((g) => g.rolle === 'Prädikat');
    if (praedikate.length !== 1) melde(datei, nr, 'braucht genau ein Prädikat');
    else if (satz.glieder.indexOf(praedikate[0]) !== 1 && satz.nur !== 'wortarten') {
      melde(datei, nr, 'Prädikat muss an zweiter Stelle stehen (Aussagesatz) – sonst "nur": "wortarten" setzen');
    }
    if (satz.woerter[0].text[0] !== satz.woerter[0].text[0].toUpperCase()) melde(datei, nr, 'erstes Wort klein geschrieben');
  });
  console.log(`✓ ${datei}: ${daten.saetze.length} Sätze`);
}

// ---------- Englisch: Vokabeln für die Teestube ----------

const englisch = new URL('../inhalte/englisch/', import.meta.url);
for (const datei of JSON.parse(readFileSync(new URL('index.json', englisch))).dateien) {
  const daten = JSON.parse(readFileSync(new URL(datei, englisch)));
  if (!daten.titel) melde(datei, '-', 'Titel fehlt');
  const gesehen = new Set();
  daten.woerter.forEach((roh, i) => {
    const nr = i + 1;
    const v = leseVokabel(roh, datei);
    if (!v.en.length) melde(datei, nr, 'englisches Wort fehlt');
    if (!v.de.length) melde(datei, nr, `deutsche Bedeutung fehlt bei „${v.en[0]}“`);
    if (gesehen.has(v.id)) melde(datei, nr, `doppelt: ${v.en[0]}`);
    gesehen.add(v.id);
    if (v.satz && !lueckensatz(v.satz)) melde(datei, nr, `Lückensatz braucht {geschweifte Klammern} um das Wort: ${v.satz}`);
  });
  console.log(`✓ ${datei}: ${daten.woerter.length} Vokabeln`);
}

if (fehler) {
  console.error(`\n${fehler} Problem(e) gefunden.`);
  process.exit(1);
}
