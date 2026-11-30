import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ablesen, addierAufgabe, aufgabe, dezimalText, gleich, kleinsterOffen, namenAufgabe, NAMEN_TYPEN, nennerName,
  ordnenAufgabe, passtAufRaster, PLAETZE, wurfAufgabe, prozentText, pruefeWurf, pruefeSumme, sprechText, text, wert, zahl,
} from '../angelsteg/logik.js';

/** Vorhersagbarer Zufall für die Tests */
function zufall(start = 1) {
  let s = start;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

test('Dezimalzahlen und Prozent', () => {
  assert.equal(dezimalText(zahl(3, 4)), '0,75');
  assert.equal(dezimalText(zahl(5, 4)), '1,25');
  assert.equal(dezimalText(zahl(1, 8)), '0,125');
  assert.equal(dezimalText(zahl(6, 3)), '2');
  assert.equal(dezimalText(zahl(1, 3)), null);
  assert.equal(prozentText(zahl(3, 4)), '75 %');
  assert.equal(prozentText(zahl(1, 8)), '12,5 %');
  assert.equal(text(zahl(7, 10, 'dezimal')), '0,7');
});

test('Vorlesen und Plankennamen', () => {
  assert.equal(sprechText(zahl(1, 2)), 'ein Halb');
  assert.equal(sprechText(zahl(3, 4)), '3 Viertel');
  assert.equal(sprechText(zahl(3, 4, 'prozent')), '75 Prozent');
  assert.equal(nennerName(12, 'dativ'), 'Zwölfteln');
  assert.equal(nennerName(2, 'viele'), 'Halbe');
});

test('Schwimmer und Planken', () => {
  const a = { ziel: zahl(3, 4) };
  assert.ok(pruefeWurf(a, 6, 8));
  assert.ok(!pruefeWurf(a, 5, 8));
  assert.ok(passtAufRaster(zahl(3, 4), 8));
  assert.ok(!passtAufRaster(zahl(3, 4), 6));
  assert.equal(ablesen(7, 10, 'dezimal'), '0,7');
  assert.equal(ablesen(3, 8), '3/8');
});

test('Alle Plätze und Stufen liefern sinnvolle Aufgaben', () => {
  const rnd = zufall(7);
  for (const [platz, info] of Object.entries(PLAETZE)) {
    info.stufen.forEach((_, stufe) => {
      for (let i = 0; i < 300; i++) {
        const a = aufgabe(platz, stufe, rnd);
        if (a.art === 'zielwurf') {
          assert.ok(wert(a.ziel) > 0 && wert(a.ziel) < a.max, `Ziel im Steg: ${text(a.ziel)}`);
          assert.ok(passtAufRaster(a.ziel, a.raster), `Ziel auf Planke: ${text(a.ziel)} / ${a.raster}`);
          assert.ok(text(a.ziel));
        }
        if (a.art === 'addieren') {
          assert.ok(wert(a.summe) <= a.max);
          if (a.rasterWahl) assert.ok(a.rasterWahl.some((g) => passtAufRaster(a.summe, g) && passtAufRaster(a.a, g)));
          assert.ok(pruefeSumme(a, a.summe.z * 12, a.summe.n * 12));
        }
        if (a.art === 'ordnen') {
          assert.equal(new Set(a.fische.map(wert)).size, a.fische.length);
          a.fische.forEach((f) => assert.ok(text(f) && wert(f) < a.max));
        }
      }
    });
  }
});

test('Neue Namen: genau eine richtige Antwort, vier Möglichkeiten', () => {
  const rnd = zufall(3);
  NAMEN_TYPEN[2].forEach((typ) => {
    for (let i = 0; i < 300; i++) {
      const a = namenAufgabe(2, rnd, typ);
      assert.equal(a.optionen.length, 4, `${typ}: ${a.optionen.map(text)}`);
      const r = a.optionen[a.richtig];
      assert.ok(gleich(r, a.fisch), `${typ}: richtige Antwort hat denselben Wert`);
      a.optionen.forEach((o) => assert.ok(text(o) !== null));
      const gleichWertig = a.optionen.filter((o) => gleich(o, a.fisch));
      assert.ok(gleichWertig.length === 1 || typ === 'kuerzen', `${typ}: ${a.optionen.map(text)}`);
      assert.ok(passtAufRaster(a.fisch, a.raster) && passtAufRaster(a.fisch, a.hilfsRaster));
    }
  });
  const k = namenAufgabe(0, zufall(5), 'kuerzen');
  assert.equal(k.frage, 'Kürze so weit wie möglich.');
});

test('Wettangeln: kleinster offener Fisch', () => {
  const fische = [zahl(3, 4), zahl(1, 5, 'dezimal'), zahl(1, 2, 'prozent')];
  assert.equal(kleinsterOffen(fische, new Set()), 1);
  assert.equal(kleinsterOffen(fische, new Set([1])), 2);
  assert.equal(ordnenAufgabe(1, zufall(9)).fische.length, 4);
});

test('Lange Leine: Summe', () => {
  const a = addierAufgabe(1, zufall(11));
  assert.ok(gleich(a.summe, { z: a.a.z * a.b.n + a.b.z * a.a.n, n: a.a.n * a.b.n }));
  assert.equal(wurfAufgabe(0, zufall(2)).max, 1);
});
