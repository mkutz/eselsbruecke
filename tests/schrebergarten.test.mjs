import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GROESSEN, GROESSEN_IDS, PLAETZE, aufgabe, ausText, beetAufgabe, gemeinsameEinheit, kleinsteOffen, normZahl, nurKommaFalsch,
  potenz, pruefe, schreibweisen, tafelZiffern, umrechnenAufgabe, umrechnungszahl, verschiebe, waageAufgabe, wertText,
} from '../schrebergarten/logik.js';

function zufall(start = 1) {
  let s = start;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Wert von [[zahl, einheit], …] in der kleinsten Einheit */
function wertVon(gid, teile) {
  return teile.reduce((summe, [z, e]) => {
    if (GROESSEN[gid].zeit) return summe + Math.round(Number(z.replace(',', '.')) * potenz(gid, e));
    const n = ausText(z, potenz(gid, e));
    assert.notEqual(n, null, `${z} ${e} geht nicht auf`);
    return summe + n;
  }, 0);
}

test('Zahlen als Text, ohne Rundungsfehler', () => {
  assert.equal(wertText(3050000, 6), '3,05');
  assert.equal(wertText(450, 3), '0,45');
  assert.equal(wertText(7000, 3), '7');
  assert.equal(wertText(12, 0), '12');
  assert.equal(normZahl(' 03,50'), '3,5');
  assert.equal(normZahl('0.25'), '0,25');
  assert.equal(normZahl(',5'), '0,5');
  assert.equal(normZahl('4,'), '4');
  assert.equal(normZahl('1,2,3'), null);
  assert.equal(normZahl(''), null);
  assert.equal(ausText('3,05', 6), 3050000);
  assert.equal(ausText('3,0000005', 6), null);
  assert.equal(verschiebe('3,05', 2), '305');
  assert.equal(verschiebe('3,05', -2), '0,0305');
  assert.equal(verschiebe('45', 3), '45000');
  assert.ok(nurKommaFalsch('3,5', '350'));
  assert.ok(nurKommaFalsch('0,045', '4,5'));
  assert.ok(!nurKommaFalsch('3,5', '3,5'));
  assert.ok(!nurKommaFalsch('3,6', '350'));
});

test('Umrechnungszahlen', () => {
  assert.equal(umrechnungszahl('flaeche', 'm²', 'dm²'), 100);
  assert.equal(umrechnungszahl('flaeche', 'ha', 'm²'), 10000);
  assert.equal(umrechnungszahl('laenge', 'km', 'm'), 1000);
  assert.equal(umrechnungszahl('volumen', 'l', 'cm³'), 1000);
  assert.equal(umrechnungszahl('volumen', 'l', 'ml'), 1000);
  assert.equal(umrechnungszahl('masse', 't', 'kg'), 1000);
  assert.equal(umrechnungszahl('zeit', 'h', 'min'), 60);
  assert.equal(umrechnungszahl('zeit', 'd', 'h'), 24);
});

test('Einheitentafel: Ziffern und Käfer', () => {
  // 0,45 kg: Käfer hinter kg → 0 in der Einerstelle von kg
  const kg = tafelZiffern('masse', 450000, 'kg');
  assert.equal(kg.join('|'), '|||||0|4|5||||');
  // Käfer hinter g: 450
  assert.equal(tafelZiffern('masse', 450000, 'g').join('|'), '||||||4|5|0|||');
  // 3,05 m² in der Flächentafel (7 Einheiten × 2 Stellen)
  const m2 = tafelZiffern('flaeche', 3050000, 'm²');
  assert.equal(m2.length, 14);
  assert.equal(m2.join(''), '305');
  assert.equal(tafelZiffern('flaeche', 3050000, 'cm²').join(''), '30500');
});

test('Prüfen: Fallen und falsches Komma', () => {
  const a = { art: 'umrechnen', gid: 'flaeche', loesung: '3,05', fallen: [{ antwort: '3,5', text: 'Zwei Stellen!' }] };
  assert.equal(pruefe(a, '3,05').ergebnis, 'richtig');
  assert.equal(pruefe(a, '3.050').ergebnis, 'richtig');
  assert.equal(pruefe(a, '3,5').ergebnis, 'falle');
  assert.equal(pruefe(a, '30,5').ergebnis, 'komma');
  assert.equal(pruefe(a, '4').ergebnis, 'falsch');
  assert.equal(pruefe(a, '').ergebnis, 'leer');
});

test('Kommakäfer: jede Aufgabe geht genau auf', () => {
  const rnd = zufall(7);
  for (const gid of GROESSEN_IDS) {
    for (const stufe of [0, 1, 2]) {
      for (let i = 0; i < 300; i++) {
        const a = umrechnenAufgabe(gid, stufe, rnd);
        const text = `${gid}/${stufe}: ${JSON.stringify(a.links)} = ${JSON.stringify(a.rechts)} ${a.loesung} ${a.einheit}`;
        assert.equal(normZahl(a.loesung), a.loesung, text);
        const links = wertVon(gid, a.links);
        const rechts = wertVon(gid, [...a.rechts, [a.loesung, a.einheit]]);
        assert.equal(links, rechts, text);
        assert.equal(links, a.n, text);
        for (const f of a.fallen) assert.notEqual(f.antwort, a.loesung, text);
        if (stufe === 1 && !GROESSEN[gid].zeit) assert.ok(`${a.links[0][0]}${a.loesung}`.includes(','), text);
      }
    }
  }
});

test('Zeit: typische Fehler werden erkannt', () => {
  const rnd = zufall(3);
  let gesehen = 0;
  for (let i = 0; i < 200; i++) {
    const a = umrechnenAufgabe('zeit', 1, rnd);
    if (a.links.length === 2) {
      const f = a.fallen[0];
      assert.equal(pruefe(a, f.antwort).ergebnis, 'falle');
      gesehen++;
    }
  }
  assert.ok(gesehen > 10);
});

test('Beete: Fläche und Umfang stimmen', () => {
  const rnd = zufall(11);
  for (const stufe of [0, 1, 2]) {
    for (let i = 0; i < 300; i++) {
      const a = beetAufgabe(stufe, rnd);
      const fl = a.a.n * a.b.n; // mm²
      const u = 2 * (a.a.n + a.b.n); // mm
      const soll = {
        flaeche: () => wertText(fl, potenz('flaeche', a.einheit)),
        umfang: () => wertText(u, potenz('laenge', a.einheit)),
        seiteAusFlaeche: () => wertText(a.b.n, potenz('laenge', a.einheit)),
        seiteAusUmfang: () => wertText(a.b.n, potenz('laenge', a.einheit)),
      }[a.frage]();
      assert.equal(a.loesung, soll, JSON.stringify(a));
      if (a.frage === 'seiteAusFlaeche') assert.equal(ausText(a.gegeben.text, 6), fl);
      if (a.frage === 'seiteAusUmfang') assert.equal(ausText(a.gegeben.text, 3), u);
      if (a.gitter) assert.equal(a.gitter.x * a.gitter.y * 10 ** potenz('flaeche', `${a.gitter.e}²`), fl);
      for (const f of a.fallen) assert.equal(pruefe(a, f.antwort).ergebnis, 'falle');
    }
  }
});

test('Erntewaage: Körbe und Regal', () => {
  const rnd = zufall(5);
  for (const gid of GROESSEN_IDS) {
    for (const stufe of [0, 1, 2]) {
      for (let i = 0; i < 200; i++) {
        const a = waageAufgabe(gid, stufe, rnd);
        const dinge = a.art === 'waage' ? a.koerbe : a.kisten;
        for (const d of dinge) assert.equal(wertVon(gid, d.teile), d.n, `${gid} ${JSON.stringify(d)}`);
        assert.ok(a.einheit, `${gid}/${stufe}: keine gemeinsame Einheit`);
        if (a.art === 'waage') {
          const [l, r] = a.koerbe.map((k) => k.n);
          assert.equal(a.loesung, l === r ? 'gleich' : (l > r ? 'links' : 'rechts'));
          assert.notEqual(a.koerbe[0].teile.at(-1)[1], a.koerbe[1].teile.at(-1)[1], 'verschiedene Einheiten');
          if (stufe === 0) assert.notEqual(a.loesung, 'gleich');
        } else {
          assert.equal(a.kisten.length, 4);
          assert.equal(new Set(a.kisten.map((k) => k.n)).size, 4);
        }
      }
    }
  }
});

test('Schreibweisen und gemeinsame Einheit', () => {
  const sw = schreibweisen('masse', 1200000).map((s) => s.map(([z, e]) => `${z} ${e}`).join(' '));
  assert.ok(sw.includes('1,2 kg'));
  assert.ok(sw.includes('1200 g'));
  assert.ok(sw.includes('1 kg 200 g'));
  assert.equal(gemeinsameEinheit('masse', [1200000, 800000]), 'g');
  const zeit = schreibweisen('zeit', 5400).map((s) => s.map(([z, e]) => `${z} ${e}`).join(' '));
  assert.ok(zeit.includes('90 min'));
  assert.ok(zeit.includes('1,5 h'));
  assert.ok(zeit.includes('1 h 30 min'));
  const fertig = new Set([1]);
  assert.equal(kleinsteOffen([{ n: 5 }, { n: 1 }, { n: 3 }], fertig), 2);
});

test('Jeder Platz liefert Aufgaben', () => {
  for (const platz of Object.keys(PLAETZE)) {
    for (const stufe of [0, 1, 2]) assert.ok(aufgabe(platz, stufe, ['flaeche', 'zeit'], zufall(stufe + 2)));
  }
});
