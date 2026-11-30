// Gemeinsame Bausteine aller Spiele: Name, Speicher, Klang, Vorlesen.

export const NAME = 'Eselsbrücke';

// Der Speicherschlüssel hängt absichtlich NICHT am Namen der Seite,
// damit ein Umbenennen keinen Fortschritt löscht.
const SPEICHER_SCHLUESSEL = 'lernspiele-fortschritt-v1';

const STANDARD = { ton: true, vorlesen: true, spiele: {} };

export function ladeFortschritt() {
  try {
    const roh = JSON.parse(localStorage.getItem(SPEICHER_SCHLUESSEL) || '{}');
    return { ...STANDARD, ...roh, spiele: { ...(roh.spiele || {}) } };
  } catch {
    return structuredClone(STANDARD);
  }
}

export function speichereFortschritt(stand) {
  try {
    localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Privates Surfen o. ä. – dann eben ohne Speichern.
  }
}

/** Liefert den Spielstand eines Spiels und eine Funktion zum Sichern. */
export function spielstand(spiel, standard = {}) {
  const alles = ladeFortschritt();
  alles.spiele[spiel] = { ...standard, ...(alles.spiele[spiel] || {}) };
  return {
    alles,
    daten: alles.spiele[spiel],
    sichern() { speichereFortschritt(alles); },
  };
}

// ---------- Klang (sanft, alles synthetisch, keine Dateien) ----------

let audio;
function ctx() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = new AC();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function ton(frequenz, start, dauer, { typ = 'sine', lautstaerke = 0.18, bis } = {}) {
  const a = ctx();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = typ;
  osc.frequency.setValueAtTime(frequenz, t);
  if (bis) osc.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(lautstaerke, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dauer + 0.05);
}

function rauschen(start, dauer, lautstaerke = 0.08) {
  const a = ctx();
  if (!a) return;
  const t = a.currentTime + start;
  const puffer = a.createBuffer(1, Math.floor(a.sampleRate * dauer), a.sampleRate);
  const d = puffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const quelle = a.createBufferSource();
  quelle.buffer = puffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  const gain = a.createGain();
  gain.gain.value = lautstaerke;
  quelle.connect(filter).connect(gain).connect(a.destination);
  quelle.start(t);
}

/**
 * iPad/iPhone: Ton und Vorlesen funktionieren erst, nachdem sie in einem echten
 * Antippen einmal gestartet wurden. Außerdem schaltet der Stumm-Modus Web Audio ab,
 * solange die Seite sich nicht als „Wiedergabe“ anmeldet.
 */
let entsperrt = false;
function entsperren() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch { /* ältere Browser */ }
  const a = ctx();
  if (a) {
    const stille = a.createBuffer(1, 1, 22050);
    const quelle = a.createBufferSource();
    quelle.buffer = stille;
    quelle.connect(a.destination);
    quelle.start(0);
  }
  if (!entsperrt && 'speechSynthesis' in window) {
    const leer = new SpeechSynthesisUtterance(' ');
    leer.volume = 0;
    window.speechSynthesis.speak(leer);
  }
  entsperrt = true;
  if (a?.state === 'running') {
    for (const typ of ['touchend', 'click', 'keydown']) document.removeEventListener(typ, entsperren, true);
  }
}

export function tonVorbereiten() {
  for (const typ of ['touchend', 'click', 'keydown']) document.addEventListener(typ, entsperren, true);
}

export const klang = {
  an: true,
  richtig() {
    if (!this.an) return;
    ton(660, 0, 0.25);
    ton(990, 0.09, 0.35, { lautstaerke: 0.14 });
  },
  hmm() {
    if (!this.an) return;
    ton(330, 0, 0.22, { typ: 'triangle', lautstaerke: 0.12, bis: 260 });
  },
  tipp() {
    if (!this.an) return;
    ton(520, 0, 0.12, { lautstaerke: 0.08 });
  },
  pfiff() {
    if (!this.an) return;
    ton(880, 0, 0.5, { typ: 'triangle', lautstaerke: 0.12 });
    ton(1100, 0.02, 0.5, { typ: 'triangle', lautstaerke: 0.08 });
    for (let i = 0; i < 6; i++) rauschen(0.6 + i * (0.42 - i * 0.04), 0.22, 0.06 + i * 0.01);
  },
  platsch() {
    if (!this.an) return;
    rauschen(0, 0.3, 0.1);
    ton(180, 0, 0.18, { typ: 'sine', lautstaerke: 0.1, bis: 90 });
  },
  fanfare() {
    if (!this.an) return;
    [523, 659, 784, 1047].forEach((f, i) => ton(f, i * 0.11, 0.4, { lautstaerke: 0.12 }));
  },
};

// ---------- Vorlesen ----------

const stimmen = {};
function stimmeFuer(sprache) {
  if (stimmen[sprache] !== undefined) return stimmen[sprache];
  const alle = window.speechSynthesis?.getVoices() || [];
  if (!alle.length) return null; // Stimmen noch nicht geladen – beim nächsten Mal erneut versuchen
  const bevorzugt = { 'de-DE': /Anna|Petra|Helena/i, 'en-GB': /Daniel|Kate|Serena|Arthur|Martha/i }[sprache];
  const basis = sprache.slice(0, 2);
  stimmen[sprache] = alle.find((s) => s.lang === sprache && bevorzugt?.test(s.name))
    || alle.find((s) => s.lang === sprache)
    || alle.find((s) => s.lang?.startsWith(basis)) || null;
  return stimmen[sprache];
}

export const vorlesen = {
  an: true,
  verfuegbar: 'speechSynthesis' in window,
  /** sprache: 'de-DE' (Standard) oder z. B. 'en-GB' */
  sprich(text, { immer = false, sprache = 'de-DE', tempo = 0.92 } = {}) {
    if (!this.verfuegbar || (!this.an && !immer)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = sprache;
    u.rate = tempo;
    const s = stimmeFuer(sprache);
    if (s) u.voice = s;
    window.speechSynthesis.speak(u);
  },
  stopp() {
    if (this.verfuegbar) window.speechSynthesis.cancel();
  },
};

// ---------- Emil und Karten ----------

/** Emil, der Esel, sagt etwas. stimmung: '' | 'gut' | 'hmm'. `text` darf HTML enthalten. */
export function emil(el, text, stimmung = '') {
  el.innerHTML = `<span class="emil" aria-hidden="true">🫏</span><p class="sprechblase ${stimmung}" role="status">${text}</p>`;
}

/** Eine Karte über allem, z. B. als Belohnung. knoepfe: [[Text, Funktion, haupt?], …] */
export function zeigeKarte(symbol, titel, text, knoepfe) {
  const el = document.createElement('div');
  el.className = 'ueberlagerung';
  el.innerHTML = `
    <div class="karte" role="dialog" aria-modal="true" aria-label="${escape(titel)}">
      <div class="gross">${symbol}</div>
      <h2>${escape(titel)}</h2>
      <p>${escape(text)}</p>
      <div class="knoepfe">${knoepfe.map(([t, , haupt], i) => `<button class="knopf ${haupt ? 'haupt' : ''}" data-i="${i}">${t}</button>`).join('')}</div>
    </div>`;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    el.remove();
    knoepfe[Number(b.dataset.i)][1]();
  });
  document.body.append(el);
  el.querySelector('.knopf.haupt, .knopf')?.focus();
}

// ---------- Kleinkram ----------

export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

export function html(strings, ...werte) {
  return strings.reduce((s, str, i) => s + str + (i < werte.length ? werte[i] : ''), '');
}

export function escape(text) {
  return String(text).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

export function zufall(liste) {
  return liste[Math.floor(Math.random() * liste.length)];
}

/** Einstellungen aus dem Speicher auf Klang und Vorlesen anwenden. */
export function einstellungenAnwenden() {
  const f = ladeFortschritt();
  klang.an = f.ton;
  vorlesen.an = f.vorlesen;
  return f;
}

export function setzeEinstellung(name, wert) {
  const f = ladeFortschritt();
  f[name] = wert;
  speichereFortschritt(f);
  einstellungenAnwenden();
}

/** Service Worker für Offline-Betrieb – nicht auf dem eigenen Rechner beim Entwickeln. */
export function offlineAktivieren(pfadZurWurzel = './') {
  const lokal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if ('serviceWorker' in navigator && !lokal) {
    navigator.serviceWorker.register(`${pfadZurWurzel}sw.js`).catch(() => {});
  }
}
