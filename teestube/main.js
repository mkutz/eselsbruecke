// Teestube: Vokabeln schreiben – mit Karteikasten und „Anschauen, abdecken, schreiben, prüfen“.

import {
  einstellungenAnwenden, emil, escape, klang, offlineAktivieren, setzeEinstellung, spielstand, tonVorbereiten, vorlesen, zufall,
} from '../assets/js/app.js';
import {
  ARTEN, FAECHER, abfrage, ganzerSatz, kastenSchluessel, leseVokabel, passtZuArt, pruefe, sortiereEin, vergleich,
  waehleRunde, wiederEinreihen,
} from './logik.js';

const INHALTE = '../inhalte/englisch/';
const app = document.querySelector('#app');
offlineAktivieren('../');
einstellungenAnwenden();
tonVorbereiten();

const stand = spielstand('teestube', { kannen: 0, kasten: {}, aus: [] });
const GEBAECK = ['🍰', '🧁', '🍪', '🥐', '🍩', '🥧', '🍓', '🍫', '🍮', '🍯', '🥞', '🧇', '🍒', '🍋', '🥨', '🍎'];
const LOB = ['Lovely!', 'Well done!', 'Brilliant!', 'Super!', 'Genau.', 'Perfect!'];
const RUNDE = 12;
let einheiten = [];

const englisch = (text) => vorlesen.sprich(text, { sprache: 'en-GB', tempo: 0.85 });

async function ladeInhalte() {
  const index = await fetch(`${INHALTE}index.json`).then((r) => r.json());
  return Promise.all(index.dateien.map(async (datei) => {
    const daten = await fetch(INHALTE + datei).then((r) => r.json());
    return { datei, titel: daten.titel, vokabeln: daten.woerter.map((w) => leseVokabel(w, datei)) };
  }));
}

const aktiveVokabeln = () => einheiten.filter((e) => !stand.daten.aus.includes(e.datei)).flatMap((e) => e.vokabeln);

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

/** Wie viele Vokabeln einer Einheit in welchem Fach liegen (Deutsch → Englisch). */
function faecher(vokabeln) {
  const zahl = Array(FAECHER).fill(0);
  for (const v of vokabeln) zahl[stand.daten.kasten[kastenSchluessel(v, 'deEn')]?.fach || 0]++;
  return zahl;
}

function zeigeStart() {
  document.body.dataset.ansicht = 'start';
  const d = stand.daten;
  const tablett = Array.from({ length: d.kannen }, (_, i) => GEBAECK[i % GEBAECK.length]);

  app.innerHTML = `
    ${kopf('Teestube', '<a class="knopf klein" href="../">← Insel</a>')}
    <div class="start">
      <section class="laden-front">
        <div class="markise" aria-hidden="true"></div>
        <div class="schild-gross">Teestube</div>
        <div class="tablett" aria-label="Dein Tablett">
          ${tablett.length ? tablett.map((e) => `<span>${e}</span>`).join('') : '<em>Noch leer – nach jeder Runde kommt etwas Leckeres aufs Tablett.</em>'}
        </div>
      </section>

      <section class="einheiten">
        <h2>Welche Vokabeln?</h2>
        ${einheiten.map((e) => {
          const f = faecher(e.vokabeln);
          const sitzen = f[3] + f[4];
          return `
          <label class="einheit">
            <input type="checkbox" data-datei="${escape(e.datei)}" ${d.aus.includes(e.datei) ? '' : 'checked'}>
            <span class="einheit-name">${escape(e.titel)} <small>${e.vokabeln.length} Wörter</small></span>
            <span class="dosen" title="${sitzen} von ${e.vokabeln.length} sitzen">
              ${f.map((n, i) => `<span class="dose f${i}" style="--anteil:${n / e.vokabeln.length}"><i></i><b>${n}</b></span>`).join('')}
            </span>
          </label>`;
        }).join('')}
        <p class="erklaerung">Die Teedosen sind dein Karteikasten: Jedes Wort, das du auf Anhieb weißt, wandert eine Dose nach rechts. Ganz rechts sitzt es.</p>
      </section>

      <section class="arten">
        ${Object.entries(ARTEN).map(([id, a]) => `
          <button class="knopf art-knopf ${id === 'test' ? 'haupt' : ''}" data-art="${id}">
            <strong>${a.titel}</strong><small>${a.text}</small>
          </button>`).join('')}
      </section>
    </div>`;

  verbindeTon();
  app.querySelectorAll('.einheit input').forEach((cb) => cb.addEventListener('change', () => {
    d.aus = d.aus.filter((x) => x !== cb.dataset.datei);
    if (!cb.checked) d.aus.push(cb.dataset.datei);
    stand.sichern();
  }));
  app.querySelectorAll('.art-knopf').forEach((b) => b.addEventListener('click', () => {
    const art = b.dataset.art;
    starteRunde(art, waehleRunde(aktiveVokabeln(), d.kasten, art, RUNDE));
  }));
}

// ---------- Eine Runde ----------

/** Buchstabenvergleich als HTML: oben das Geschriebene, unten das richtige Wort. */
function vergleichHTML(eingabe, ziel) {
  const teile = vergleich(eingabe, ziel);
  const oben = teile.map((t) => {
    if (t.art === 'gleich') return escape(t.ist);
    if (t.art === 'fehlt') return '<span class="b fehlt">_</span>';
    return `<span class="b ${t.art}">${escape(t.ist)}</span>`;
  }).join('');
  const unten = teile.filter((t) => t.art !== 'zuviel').map((t) => (t.art === 'gleich' ? escape(t.soll)
    : `<span class="b soll">${escape(t.soll)}</span>`)).join('');
  return `<div class="vergleich"><div class="ist" aria-label="Du hast geschrieben">${oben}</div><div class="soll-zeile" aria-label="Richtig ist">${unten}</div></div>`;
}

function starteRunde(art, vokabeln) {
  if (!vokabeln.length) {
    app.querySelector('.arten')?.insertAdjacentHTML('beforebegin', '<p class="warnung">Für diese Abfrage gibt es in den gewählten Einheiten keine passenden Wörter.</p>');
    return;
  }
  document.body.dataset.ansicht = 'spiel';
  const d = stand.daten;
  let stapel = vokabeln.map((v) => ({ v, a: abfrage(v, art), erster: true }));
  const anzahl = stapel.length;
  const fertig = [];
  const schwierig = new Set();
  let karte = null;
  let phase = 'frage'; // frage → richtig | abschreiben
  let abgedeckt = false;
  let weiterTimer = null;

  app.innerHTML = `
    ${kopf(ARTEN[art].titel, '<button class="knopf klein" id="zurueck">← Teestube</button>')}
    <main class="spielfeld">
      <div class="emil-zeile kompakt" id="emil"></div>
      <section class="karteikarte" id="karte" aria-live="polite"></section>
      <form class="eingabe-zeile" id="form" autocomplete="off">
        <input id="eingabe" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
          enterkeyhint="done" aria-label="Deine Antwort">
        <button class="knopf haupt" id="pruefen" type="submit">Prüfen</button>
      </form>
      <div class="neben-knoepfe" id="neben"></div>
      <div class="tassen" id="tassen" aria-label="Fortschritt"></div>
    </main>`;
  verbindeTon();

  const kartenEl = app.querySelector('#karte');
  const eingabe = app.querySelector('#eingabe');
  const pruefKnopf = app.querySelector('#pruefen');
  const neben = app.querySelector('#neben');
  const sag = (text, stimmung) => emil(app.querySelector('#emil'), text, stimmung);
  app.querySelector('#zurueck').addEventListener('click', () => { clearTimeout(weiterTimer); vorlesen.stopp(); zeigeStart(); });

  const tassen = () => {
    app.querySelector('#tassen').innerHTML = Array.from({ length: anzahl }, (_, i) => `<span class="${i < fertig.length ? 'voll' : ''}">${i < fertig.length ? '☕' : '○'}</span>`).join('');
  };

  /** Knöpfe unter der Eingabe; jeder Klick holt die Tastatur zurück. */
  function knoepfe(liste) {
    neben.innerHTML = liste.map(([text, , klasse = ''], i) => `<button class="knopf klein ${klasse}" type="button" data-i="${i}">${text}</button>`).join('');
    neben.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      eingabe.focus();
      liste[Number(b.dataset.i)][1]();
    }));
  }

  function zeigeFrage() {
    clearTimeout(weiterTimer);
    if (!stapel.length) { rundeFertig(); return; }
    karte = stapel[0];
    phase = 'frage';
    const { a } = karte;
    eingabe.value = '';
    eingabe.lang = a.sprache === 'en' ? 'en' : 'de';
    eingabe.placeholder = a.sprache === 'en' ? 'auf Englisch …' : 'auf Deutsch …';
    eingabe.classList.remove('abschreiben');
    pruefKnopf.textContent = 'Prüfen';
    const wieder = karte.erster ? '' : '<span class="wieder">noch einmal</span>';
    if (a.art === 'luecke') {
      kartenEl.innerHTML = `
        <div class="karten-kopf">Lückensatz ${wieder}</div>
        <p class="satz">${escape(a.luecke.vorher)}<span class="luecke">?</span>${escape(a.luecke.nachher)}</p>
        <p class="bedeutung">(${escape(a.frage)})</p>`;
    } else {
      kartenEl.innerHTML = `
        <div class="karten-kopf">${a.art === 'deEn' ? 'Deutsch → Englisch' : 'Englisch → Deutsch'} ${wieder}</div>
        <p class="frage-wort" lang="${a.art === 'deEn' ? 'de' : 'en'}">${escape(a.frage)}</p>
        ${karte.v.hinweis ? `<p class="bedeutung">${escape(karte.v.hinweis)}</p>` : ''}`;
    }
    if (a.art === 'enDe') englisch(a.frage);
    else if (a.art === 'deEn') vorlesen.sprich(a.frage);
    knoepfe([
      ['🔊 Vorlesen', () => (a.art === 'deEn' ? vorlesen.sprich(a.frage, { immer: true }) : englisch(a.art === 'luecke' ? ganzerSatz(karte.v.satz).replace(a.luecke.wort, '…') : a.frage))],
      ['Weiß ich nicht', () => auswerten(true)],
    ]);
    if (fertig.length === 0 && karte.erster && stapel.length === anzahl) {
      sag(a.sprache === 'en' ? 'Schreib das englische Wort und drück auf Prüfen.' : 'Schreib, was das Wort auf Deutsch heißt.');
    }
    tassen();
  }

  function englischesWort() {
    const { a } = karte;
    return a.art === 'luecke' ? ganzerSatz(karte.v.satz) : karte.v.en[0];
  }

  function loesungHTML() {
    const { a } = karte;
    if (a.art === 'luecke') return `<p class="satz">${escape(a.luecke.vorher)}<span class="luecke voll">${escape(a.luecke.wort)}</span>${escape(a.luecke.nachher)}</p>`;
    if (a.art === 'enDe') return `<p class="frage-wort" lang="en">${escape(a.frage)}</p><p class="loesung">= ${escape(karte.v.de.join('; '))}</p>`;
    return `<p class="frage-wort">${escape(a.frage)}</p><p class="loesung" lang="en">= ${escape(karte.v.en.join(' / '))}</p>`;
  }

  /** Nur die Frage, ohne Lösung – beim Abschreiben steht die Lösung im abdeckbaren Feld. */
  function frageHTML() {
    const { a } = karte;
    if (a.art === 'luecke') return `<p class="satz">${escape(a.luecke.vorher)}<span class="luecke">?</span>${escape(a.luecke.nachher)}</p>`;
    return `<p class="frage-klein" lang="${a.art === 'enDe' ? 'en' : 'de'}">${escape(a.frage)}</p>`;
  }

  /** Erster Versuch zählt für den Karteikasten. */
  function merke(aufAnhieb) {
    if (!karte.erster) return;
    const k = kastenSchluessel(karte.v, karte.a.art);
    karte.vorher = d.kasten[k];
    d.kasten[k] = sortiereEin(d.kasten[k], aufAnhieb);
    if (!aufAnhieb) schwierig.add(karte.v);
    karte.erster = false;
    stand.sichern();
  }

  function richtig(notiz) {
    merke(karte.erster);
    klang.richtig();
    phase = 'richtig';
    stapel = stapel.slice(1);
    fertig.push(karte);
    tassen();
    const extra = {
      ohneTo: `<p class="notiz">Im Test besser mit „to“: <b lang="en">${escape(karte.v.en[0])}</b></p>`,
      form: `<p class="notiz">Denk auch an die Vergangenheit: <b lang="en">${escape(karte.v.en[0])}</b></p>`,
    }[notiz] || '';
    kartenEl.innerHTML = `<div class="karten-kopf gut">✓ ${zufall(LOB)}</div>${loesungHTML()}${extra}`;
    sag({
      ohneTo: 'Richtig! Verben stehen im Vokabelheft meist mit „to“.',
      form: 'Richtig! Das ist ein unregelmäßiges Verb – die Vergangenheitsform gehört dazu.',
    }[notiz] || zufall(LOB), 'gut');
    englisch(englischesWort());
    pruefKnopf.textContent = 'Weiter';
    knoepfe([['🔊 Noch mal hören', () => englisch(englischesWort())]]);
    weiterTimer = setTimeout(zeigeFrage, notiz ? 3200 : 1800);
  }

  /** Anschauen, abdecken, schreiben, prüfen. */
  function abschreiben(ziel, html, hinweis) {
    phase = 'abschreiben';
    abgedeckt = false;
    karte.ziel = ziel;
    eingabe.value = '';
    eingabe.classList.add('abschreiben');
    eingabe.placeholder = 'Jetzt du – aus dem Kopf';
    eingabe.lang = karte.a.sprache === 'en' ? 'en' : 'de';
    kartenEl.innerHTML = `${html}
      <div class="merk-wort" id="merk"><span lang="${eingabe.lang}">${escape(ziel)}</span></div>`;
    sag(hinweis, 'hmm');
    pruefKnopf.textContent = 'Prüfen';
    const knoepfeListe = [['👀 Noch mal ansehen', () => { decke(false); eingabe.value = ''; }]];
    if (karte.a.sprache === 'en') knoepfeListe.unshift(['🔊 Anhören', () => englisch(ziel)]);
    if (karte.a.art === 'enDe' && karte.eigene) {
      knoepfeListe.push(['Meins stimmt auch', () => { abgedeckt = true; zaehltDoch(); }, 'leise']);
    }
    knoepfe(knoepfeListe);
    if (karte.a.sprache === 'en') englisch(ziel);
  }

  function decke(zu) {
    abgedeckt = zu;
    app.querySelector('#merk')?.classList.toggle('zu', zu);
  }

  eingabe.addEventListener('input', () => {
    if (phase === 'abschreiben' && !abgedeckt && eingabe.value) decke(true);
  });

  /** Bei Englisch → Deutsch gibt es oft mehrere richtige Bedeutungen. */
  function zaehltDoch() {
    const k = kastenSchluessel(karte.v, karte.a.art);
    if (karte.vorher) d.kasten[k] = karte.vorher; else delete d.kasten[k];
    schwierig.delete(karte.v);
    karte.erster = true;
    stapel = stapel.filter((k) => k !== karte);
    stapel.unshift(karte);
    richtig();
  }

  function auswerten(weissNicht = false) {
    if (phase === 'richtig') { zeigeFrage(); return; }
    const text = eingabe.value;
    if (phase === 'abschreiben') {
      if (!text.trim()) return;
      const r = pruefe(text, [karte.ziel], karte.a.sprache);
      if (r.ergebnis === 'richtig' && !r.notiz) {
        klang.tipp();
        merke(false);
        stapel = wiederEinreihen(stapel.slice(1), karte, Math.min(3, stapel.length - 1));
        kartenEl.innerHTML = `<div class="karten-kopf gut">✓ Gut abgeschrieben</div>${loesungHTML()}`;
        sag('Gemerkt! Das Wort kommt gleich noch einmal – dann aus dem Kopf.', 'gut');
        phase = 'richtig';
        pruefKnopf.textContent = 'Weiter';
        knoepfe([]);
        weiterTimer = setTimeout(zeigeFrage, 1600);
        return;
      }
      klang.hmm();
      kartenEl.querySelector('.vergleich')?.remove();
      kartenEl.querySelector('#merk').insertAdjacentHTML('beforebegin', vergleichHTML(normalisiereAnzeige(text), karte.ziel));
      decke(false);
      eingabe.value = '';
      sag('Noch nicht ganz. Schau dir die markierten Buchstaben an und versuch es noch mal.', 'hmm');
      return;
    }

    if (!weissNicht && !text.trim()) return;
    const r = weissNicht ? { ergebnis: 'falsch', ziel: karte.a.loesungen[0] } : pruefe(text, karte.a.loesungen, karte.a.sprache);
    if (r.ergebnis === 'richtig') { richtig(r.notiz); return; }

    klang.hmm();
    merke(false);
    karte.eigene = !weissNicht && karte.a.art === 'enDe';
    const ziel = r.ziel;
    if (r.ergebnis === 'fast') {
      const hinweis = r.notiz === 'gross'
        ? 'Fast! Nur die Groß- und Kleinschreibung stimmt nicht. Schau genau hin, dann schreib es noch mal.'
        : 'Fast! Die markierten Buchstaben stimmen noch nicht. Präg dir das Wort ein – sobald du tippst, wird es abgedeckt.';
      abschreiben(ziel, `<div class="karten-kopf hmm">Fast!</div>${frageHTML()}${vergleichHTML(normalisiereAnzeige(text), ziel)}`, hinweis);
    } else {
      const hinweis = weissNicht
        ? 'Kein Problem – dafür üben wir ja. Schau dir das Wort genau an. Sobald du tippst, wird es abgedeckt.'
        : (karte.eigene
          ? 'Das steht so nicht auf der Karte. Wenn deine Bedeutung auch stimmt, tipp auf „Meins stimmt auch“. Sonst: Wort ansehen, dann aus dem Kopf schreiben.'
          : 'Das war ein anderes Wort. Schau dir das richtige genau an – sobald du tippst, wird es abgedeckt.');
      abschreiben(ziel, `<div class="karten-kopf hmm">${weissNicht ? 'So heißt es:' : 'Richtig wäre:'}</div>${frageHTML()}`, hinweis);
    }
  }

  app.querySelector('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    eingabe.focus();
    auswerten();
  });

  function rundeFertig() {
    phase = 'fertig';
    d.kannen++;
    stand.sichern();
    klang.fanfare();
    eingabe.blur();
    const neu = GEBAECK[(d.kannen - 1) % GEBAECK.length];
    const liste = [...schwierig];
    app.querySelector('.spielfeld').innerHTML = `
      <section class="ende">
        <div class="gross">${neu}</div>
        <h2>Die Kanne ist leer – Runde geschafft!</h2>
        <p>${anzahl - liste.length} von ${anzahl} Wörtern auf Anhieb gewusst.</p>
        ${liste.length ? `
          <h3>Diese Wörter waren knifflig:</h3>
          <ul class="knifflig">${liste.map((v) => `<li><span>${escape(v.de.join('; '))}</span><b lang="en">${escape(v.en.join(' / '))}</b></li>`).join('')}</ul>` : '<p>Alles auf Anhieb – großartig!</p>'}
        <div class="knoepfe">
          <button class="knopf" id="zurStube">Zur Teestube</button>
          ${liste.length ? '<button class="knopf" id="nurKnifflig">Nur die kniffligen</button>' : ''}
          <button class="knopf haupt" id="nochmal">Neue Runde</button>
        </div>
      </section>`;
    app.querySelector('#zurStube').addEventListener('click', zeigeStart);
    app.querySelector('#nochmal').addEventListener('click', () => starteRunde(art, waehleRunde(aktiveVokabeln(), d.kasten, art, RUNDE)));
    app.querySelector('#nurKnifflig')?.addEventListener('click', () => starteRunde(art, liste.filter((v) => passtZuArt(v, art))));
  }

  zeigeFrage();
  eingabe.focus();
}

const normalisiereAnzeige = (s) => s.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'");

// ---------- Los geht's ----------

app.innerHTML = '<div class="laden">🫖<p>Das Wasser kocht …</p></div>';
try {
  einheiten = await ladeInhalte();
  zeigeStart();
} catch (fehler) {
  console.error(fehler);
  app.innerHTML = '<div class="laden"><p>Die Vokabeln konnten nicht geladen werden. Bist du online?</p><a class="knopf" href="../">← Zur Insel</a></div>';
}
