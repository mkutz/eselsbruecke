import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  abfrage, leseVokabel, lueckensatz, pruefe, sortiereEin, varianten, vergleich, waehleRunde, wiederEinreihen,
} from '../teestube/logik.js';

test('richtig, fast, falsch', () => {
  assert.equal(pruefe('delicious', ['delicious']).ergebnis, 'richtig');
  assert.equal(pruefe('  Delicious ', ['delicious']).ergebnis, 'richtig');
  assert.equal(pruefe('delicous', ['delicious']).ergebnis, 'fast');
  assert.equal(pruefe('tasty', ['delicious']).ergebnis, 'falsch');
  assert.equal(pruefe('', ['tea']).ergebnis, 'falsch');
});

test('Großschreibung im Englischen zählt', () => {
  const r = pruefe('wednesday', ['Wednesday']);
  assert.equal(r.ergebnis, 'fast');
  assert.equal(r.notiz, 'gross');
});

test('iPad-Apostroph und „to“', () => {
  assert.equal(pruefe('don’t', ["don't"]).ergebnis, 'richtig');
  const r = pruefe('order', ['to order']);
  assert.equal(r.ergebnis, 'richtig');
  assert.equal(r.notiz, 'ohneTo');
});

test('Unregelmäßige Verben: Grundform reicht, mit Erinnerung', () => {
  const en = ['to lend, lent (to)'];
  assert.equal(pruefe('to lend, lent', en).ergebnis, 'richtig');
  assert.equal(pruefe('to lend, lent to', en).ergebnis, 'richtig');
  const r = pruefe('to lend', en);
  assert.equal(r.ergebnis, 'richtig');
  assert.equal(r.notiz, 'form');
  assert.equal(pruefe('lend', en).notiz, 'form');
  assert.equal(pruefe('to get on', ['to get on, got on (the bus)']).ergebnis, 'richtig');
  assert.equal(pruefe('to lnd', en).ergebnis, 'fast');
});

test('Deutsch: Artikel und Klammern sind freiwillig, mehrere Bedeutungen', () => {
  const de = leseVokabel({ en: 'to share', de: '(sich etwas) teilen; aufteilen' }).de;
  assert.deepEqual(de, ['(sich etwas) teilen', 'aufteilen']);
  assert.equal(pruefe('teilen', de, 'de').ergebnis, 'richtig');
  assert.equal(pruefe('sich etwas teilen', de, 'de').ergebnis, 'richtig');
  assert.equal(pruefe('aufteilen', de, 'de').ergebnis, 'richtig');
  assert.equal(pruefe('Rechnung', ['die Rechnung'], 'de').ergebnis, 'richtig');
  assert.ok(varianten(['(be)zahlen'], 'de').includes('zahlen'));
});

test('Vergleich zeigt falsche, fehlende und überzählige Buchstaben', () => {
  const v = vergleich('delicous', 'delicious');
  assert.deepEqual(v.filter((t) => t.art !== 'gleich'), [{ art: 'fehlt', ist: '', soll: 'i' }]);
  const w = vergleich('wednsday', 'Wednesday');
  assert.equal(w[0].art, 'falsch'); // w statt W
  assert.ok(w.some((t) => t.art === 'fehlt' && t.soll === 'e'));
  assert.ok(vergleich('biscuitt', 'biscuit').some((t) => t.art === 'zuviel'));
});

test('Lückensätze', () => {
  assert.deepEqual(lueckensatz('We {go} home.'), { vorher: 'We ', wort: 'go', nachher: ' home.' });
  assert.equal(lueckensatz('kein Satz'), null);
  const v = leseVokabel({ en: 'to go', de: 'gehen', satz: 'She {goes} home.' }, 'u1');
  assert.deepEqual(abfrage(v, 'luecke').loesungen, ['goes']);
});

test('Karteikasten', () => {
  const vs = ['a', 'b', 'c'].map((en) => leseVokabel({ en, de: en.toUpperCase() }, 'u'));
  const kasten = { 'deEn|u:a': { fach: 4 }, 'deEn|u:b': { fach: 0 } };
  const runde = waehleRunde(vs, kasten, 'deEn', 2, () => 0);
  assert.deepEqual(runde.map((v) => v.en[0]).sort(), ['b', 'c']);
  assert.equal(sortiereEin({ fach: 2 }, true).fach, 3);
  assert.equal(sortiereEin({ fach: 2 }, false).fach, 0);
  assert.deepEqual(wiederEinreihen([1, 2, 3, 4, 5], 9), [1, 2, 3, 9, 4, 5]);
  assert.deepEqual(wiederEinreihen([1], 9), [1, 9]);
});
