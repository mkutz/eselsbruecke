import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  leseSatz, satzText, teileAusKupplungen, pruefeTeile, umstellungen, frageprobe, passtZurStufe, SATZGLIED_STUFEN, WORTART_STUFEN,
} from '../satzbahnhof/logik.js';

const hund = leseSatz({
  glieder: [
    { rolle: 'Subjekt', woerter: ['Der/Art', 'alte/Adj', 'Hund/N'] },
    { rolle: 'Prädikat', woerter: ['schläft/V'] },
    { rolle: 'Ort', frage: 'Wo', woerter: ['unter/Präp', 'dem/Art', 'Tisch/N'] },
  ],
});

const zug = leseSatz({
  glieder: [
    { rolle: 'Zeit', woerter: ['Am/Präp', 'Morgen/N'] },
    { rolle: 'Prädikat', woerter: ['pfeift/V'] },
    { rolle: 'Subjekt', woerter: ['der/Art', 'Zug/N'] },
    { rolle: 'ArtUndWeise', woerter: ['laut/Adj'] },
  ],
});

const kinder = leseSatz({
  glieder: [
    { rolle: 'Subjekt', woerter: ['Die/Art', 'Kinder/N'] },
    { rolle: 'Prädikat', woerter: ['danken/V'], frageVerb: 'dankt' },
    { rolle: 'Dativobjekt', woerter: ['dem/Art', 'Busfahrer/N'] },
  ],
});

test('Satztext wird aus den Gliedern zusammengesetzt', () => {
  assert.equal(hund.text, 'Der alte Hund schläft unter dem Tisch.');
});

test('Groß- und Kleinschreibung beim Umstellen', () => {
  const [z, p, s, a] = zug.glieder.map((g) => g.woerter);
  assert.equal(satzText([s, p, z, a]), 'Der Zug pfeift am Morgen laut.');
  assert.equal(satzText([a, p, s, z]), 'Laut pfeift der Zug am Morgen.');
});

test('Kupplungen ergeben Teile', () => {
  assert.deepEqual(teileAusKupplungen(4, [true, false, true]), [[0, 1], [2, 3]]);
});

test('richtige Teile werden erkannt', () => {
  const teile = teileAusKupplungen(7, [true, true, false, false, true, true]);
  assert.equal(pruefeTeile(hund, teile).ok, true);
});

test('zu kurze, zu lange und Prädikat-Teile werden unterschieden', () => {
  // Der alte Hund | schläft | unter | dem Tisch
  assert.deepEqual(pruefeTeile(hund, [[0, 1, 2], [3], [4], [5, 6]]).probleme, [null, null, 'zu-kurz', 'zu-kurz']);
  // Der alte Hund schläft | unter dem Tisch
  assert.deepEqual(pruefeTeile(hund, [[0, 1, 2, 3], [4, 5, 6]]).probleme, ['prädikat', null]);
  // Am Morgen | pfeift | der Zug laut
  assert.deepEqual(pruefeTeile(zug, [[0, 1], [2], [3, 4, 5]]).probleme, [null, null, 'zu-lang']);
});

test('Umstellprobe: Verb bleibt an zweiter Stelle, schiefe Umstellungen werden markiert', () => {
  const u = umstellungen(hund, [[0, 1, 2], [3], [4], [5, 6]]);
  assert.deepEqual(u.map((x) => [x.text, x.gueltig]), [
    ['Unter schläft der alte Hund dem Tisch.', false],
    ['Dem Tisch schläft der alte Hund unter.', false],
  ]);
  const gut = umstellungen(hund, [[0, 1, 2], [3], [4, 5, 6]]);
  assert.deepEqual(gut.map((x) => [x.text, x.gueltig]), [['Unter dem Tisch schläft der alte Hund.', true]]);
});

test('Frageprobe baut passende Fragen', () => {
  assert.equal(frageprobe(hund, 2, 'Ort').frage, 'Wo schläft der alte Hund?');
  assert.equal(frageprobe(hund, 2, 'Ort').antwort, 'unter dem Tisch');
  assert.equal(frageprobe(hund, 2, 'Ort').richtig, true);
  assert.equal(frageprobe(hund, 0, 'Subjekt').frage, 'Wer oder was schläft unter dem Tisch?');
  assert.equal(frageprobe(hund, 0, 'Subjekt').antwort, 'der alte Hund');
  assert.equal(frageprobe(hund, 1, 'Prädikat').frage, 'Was tut der alte Hund unter dem Tisch?');
  assert.equal(frageprobe(zug, 0, 'Zeit').frage, 'Wann pfeift der Zug laut?');
  assert.equal(frageprobe(zug, 0, 'Dativobjekt').richtig, false);
});

test('Plural-Subjekt: Frageverb wird angepasst', () => {
  assert.equal(frageprobe(kinder, 0, 'Subjekt').frage, 'Wer oder was dankt dem Busfahrer?');
  assert.equal(frageprobe(kinder, 1, 'Prädikat').frage, 'Was tun die Kinder dem Busfahrer?');
});

test('Stufen filtern Sätze', () => {
  assert.equal(passtZurStufe(hund, 'satzglieder', SATZGLIED_STUFEN[0]), false);
  assert.equal(passtZurStufe(kinder, 'satzglieder', SATZGLIED_STUFEN[0]), true);
  // Gleis 1, Stufe 3: nur Sätze mit Präposition, Konjunktion oder Adverb
  assert.equal(passtZurStufe(hund, 'wortarten', WORTART_STUFEN[2]), true);
  assert.equal(passtZurStufe(kinder, 'wortarten', WORTART_STUFEN[2]), false);
});
