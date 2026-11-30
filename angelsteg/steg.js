// Der Steg als Zahlenstrahl: Planken, Schwimmer an der Angelschnur, Fische und Leinen.

import { escape } from '../assets/js/app.js';
import { ablesen, text, wert } from './logik.js';

/** Eine Zahl hübsch: Brüche übereinander, sonst Text. */
export function zahlHTML(a) {
  if (a.form === 'bruch') {
    return `<span class="bruch" role="math" aria-label="${a.z}/${a.n}"><span>${a.z}</span><span>${a.n}</span></span>`;
  }
  return `<span class="dez">${escape(text(a))}</span>`;
}

/** Wie zahlHTML, aber für Werte, die nur als Plankenstand k/g vorliegen. */
export function ablesenHTML(k, g, form) {
  return form === 'bruch' ? zahlHTML({ z: k, n: g, form }) : `<span class="dez">${escape(ablesen(k, g, form))}</span>`;
}

export class Steg {
  constructor(el) {
    el.innerHTML = `
      <div class="szene">
        <div class="ufer" aria-hidden="true"><span class="esel">🫏</span></div>
        <div class="wasser" aria-hidden="true"></div>
        <svg class="schnur" aria-hidden="true"><path class="rute"/><path class="faden"/></svg>
        <div class="linie">
          <div class="oben"></div>
          <div class="ganze"></div>
          <div class="planken"></div>
          <div class="gezaehlt"></div>
          <div class="feinstriche"></div>
          <div class="beschriftung"></div>
          <div class="unten"></div>
          <div class="schwimmer" hidden><span class="korpus"></span><span class="anzeige"></span></div>
        </div>
        <div class="schwarm"></div>
      </div>`;
    this.szene = el.querySelector('.szene');
    this.linie = el.querySelector('.linie');
    this.teile = Object.fromEntries(['oben', 'ganze', 'planken', 'gezaehlt', 'feinstriche', 'beschriftung', 'unten', 'schwimmer']
      .map((t) => [t, this.linie.querySelector(`.${t}`)]));
    this.schwarmEl = el.querySelector('.schwarm');
    this.svg = el.querySelector('.schnur');
    this.max = 1;
    this.g = 4;
    this.k = 0;
    this.beweglich = false;
    this.form = 'bruch';
    this.anzeigeAn = false;
    this.beiSchwimmer = null;

    this.szene.addEventListener('pointerdown', (e) => {
      if (!this.beweglich || e.target.closest('button')) return;
      this.szene.setPointerCapture(e.pointerId);
      this.zieheZu(e.clientX);
      const weg = () => { this.szene.removeEventListener('pointermove', bewege); };
      const bewege = (ev) => this.zieheZu(ev.clientX);
      this.szene.addEventListener('pointermove', bewege);
      this.szene.addEventListener('pointerup', weg, { once: true });
      this.szene.addEventListener('pointercancel', weg, { once: true });
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => this.schnur()).observe(this.szene);
  }

  x(w) { return `${(w / this.max) * 100}%`; }

  /** Länge des Stegs (1 oder 2 Ganze). */
  setzeMax(max) {
    this.max = max;
    this.teile.ganze.innerHTML = Array.from({ length: max + 1 }, (_, i) => `
      <span class="ganzes" style="left:${this.x(i)}">${i}</span><span class="pfahl" style="left:${this.x(i)}"></span>`).join('');
    this.raster(this.g);
  }

  /**
   * Teilt jedes Ganze in g Planken. beschriftung: null | 'bruch' | 'dezimal' | 'prozent'
   * Bei sehr feinen Rastern (Hundertstel) gibt es Zehntel-Planken mit feinen Strichen.
   */
  raster(g, { beschriftung = null } = {}) {
    const neu = g !== this.g;
    this.g = g;
    const fein = g > 24;
    const planken = (fein ? 10 : g) * this.max;
    this.teile.planken.innerHTML = '<span class="planke"></span>'.repeat(planken);
    this.teile.planken.classList.toggle('viele', planken > 24);
    this.teile.feinstriche.style.setProperty('--anzahl', fein ? g * this.max : 0);
    this.teile.feinstriche.hidden = !fein;
    if (neu) this.teile.planken.animate([{ opacity: 0.3, transform: 'scaleY(0.85)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });

    let marken = '';
    if (beschriftung) {
      const schritt = fein ? g / 10 : 1;
      for (let i = schritt; i < g * this.max; i += schritt) {
        if (i % g === 0) continue;
        marken += `<span class="marke ${beschriftung}" style="left:${this.x(i / g)}">${ablesenHTML(i, g, beschriftung)}</span>`;
      }
    }
    this.teile.beschriftung.innerHTML = marken;
    this.teile.beschriftung.classList.toggle('eng', g * this.max > 12 && !fein);
    this.schwimmerSetzen(Math.min(this.k, g * this.max));
  }

  // ---------- Schwimmer ----------

  schwimmer(an, { anzeige = false, form = 'bruch' } = {}) {
    this.beweglich = an;
    this.anzeigeAn = anzeige;
    this.form = form;
    this.teile.schwimmer.hidden = !an;
    this.teile.gezaehlt.hidden = !an;
    if (an) this.schwimmerSetzen(this.k);
    this.schnur();
  }

  schwimmerSetzen(k) {
    this.k = Math.max(0, Math.min(this.g * this.max, k));
    const anteil = this.k / this.g;
    this.teile.schwimmer.style.left = this.x(anteil);
    this.teile.gezaehlt.style.width = this.x(anteil);
    const anz = this.teile.schwimmer.querySelector('.anzeige');
    anz.innerHTML = this.anzeigeAn ? ablesenHTML(this.k, this.g, this.form) : '';
    anz.hidden = !this.anzeigeAn;
    this.schnur();
    this.beiSchwimmer?.(this.k);
  }

  schiebe(schritte) { this.schwimmerSetzen(this.k + schritte); }

  zieheZu(clientX) {
    const r = this.linie.getBoundingClientRect();
    const anteil = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    const k = Math.round(anteil * this.g * this.max);
    if (k !== this.k) this.schwimmerSetzen(k);
  }

  /** Rute und Angelschnur neu zeichnen. */
  schnur() {
    const s = this.szene.getBoundingClientRect();
    if (!s.width) return;
    this.svg.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
    const esel = this.szene.querySelector('.esel').getBoundingClientRect();
    const hand = { x: esel.right - s.left - 6, y: esel.top - s.top + esel.height * 0.55 };
    const spitze = { x: hand.x + 46, y: hand.y - 70 };
    this.svg.querySelector('.rute').setAttribute('d', `M${hand.x} ${hand.y} Q${hand.x + 14} ${hand.y - 50} ${spitze.x} ${spitze.y}`);
    let ziel;
    if (!this.teile.schwimmer.hidden) {
      // Aus dem Plankenstand rechnen – der Schwimmer selbst gleitet noch (CSS-Übergang).
      const l = this.linie.getBoundingClientRect();
      const p = this.teile.schwimmer.querySelector('.korpus').getBoundingClientRect();
      ziel = { x: l.left - s.left + (this.k / this.g / this.max) * l.width, y: p.top - s.top + 2 };
    } else {
      const w = this.szene.querySelector('.wasser').getBoundingClientRect();
      ziel = { x: spitze.x + 18, y: w.top - s.top + 14 };
    }
    const mitte = { x: (spitze.x + ziel.x) / 2, y: Math.max(spitze.y, ziel.y) + 10 };
    this.svg.querySelector('.faden').setAttribute('d', `M${spitze.x} ${spitze.y} Q${mitte.x} ${mitte.y} ${ziel.x} ${ziel.y}`);
  }

  // ---------- Fische, Schilder, Leinen ----------

  /** Ein Fisch an seiner Stelle unter dem Steg, mit Schild darüber. */
  fisch(a, { schild = zahlHTML(a), klasse = '' } = {}) {
    const el = document.createElement('div');
    el.className = `fischmarke ${klasse}`;
    el.style.left = this.x(wert(a));
    // Schilder abwechselnd hoch und tief, damit nahe Fische sich nicht verdecken
    el.style.setProperty('--reihe', this.linie.querySelectorAll('.fischmarke:not(.schatten)').length % 2);
    el.innerHTML = `${schild === null ? '' : `<div class="schild">${schild}</div>`}<span class="fisch">🐟</span>`;
    this.linie.append(el);
    return el;
  }

  /** Ein Leinenstück über dem Steg von `von` bis `bis`. */
  leine(von, bis, inhalt, farbe) {
    const el = document.createElement('div');
    el.className = 'leinenstueck';
    el.style.left = this.x(von);
    el.style.width = this.x(bis - von);
    el.style.setProperty('--farbe', farbe);
    el.innerHTML = `<span class="leinen-text">${inhalt}</span><span class="ende" aria-hidden="true"></span>`;
    this.teile.oben.append(el);
    return el;
  }

  leeren() {
    this.linie.querySelectorAll('.fischmarke, .springer, .ring').forEach((e) => e.remove());
    this.teile.oben.innerHTML = '';
    this.schwarmEl.innerHTML = '';
  }

  /** Ein Fisch springt am Schwimmer aus dem Wasser. */
  async fang() {
    const el = document.createElement('span');
    el.className = 'springer';
    el.textContent = '🐟';
    el.style.left = this.x(this.k / this.g);
    this.linie.append(el);
    await el.animate([
      { transform: 'translate(-50%, 30px) scale(0.4)', opacity: 0 },
      { transform: 'translate(-50%, -150px) rotate(-25deg) scale(1.3)', opacity: 1, offset: 0.55 },
      { transform: 'translate(-50%, -120px) rotate(15deg) scale(1.1)', opacity: 1 },
    ], { duration: 900, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' }).finished;
    el.remove();
  }

  /** Wellenring dort, wo der Schwimmer ins Wasser fällt. */
  platsch() {
    const el = document.createElement('span');
    el.className = 'ring';
    el.style.left = this.x(this.k / this.g);
    this.linie.append(el);
    el.animate([{ transform: 'translate(-50%, -50%) scale(0.2)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.6)', opacity: 0 }],
      { duration: 700, easing: 'ease-out' }).finished.then(() => el.remove());
    this.teile.schwimmer.animate([{ transform: 'translate(-50%, -14px)' }, { transform: 'translate(-50%, 4px)' }, { transform: 'translate(-50%, 0)' }],
      { duration: 450, easing: 'ease-out' });
  }

  // ---------- Schwarm (Wettangeln) ----------

  schwarm(fische, beiTipp) {
    this.schwarmEl.innerHTML = fische.map((f, i) => `
      <button class="schwimmfisch" data-i="${i}" style="--verzug:${(i * 0.37) % 1.3}s" aria-label="Fisch ${escape(text(f))}">
        <span class="schild">${zahlHTML(f)}</span><span class="fisch">🐟</span>
      </button>`).join('');
    this.schwarmEl.onclick = (e) => {
      const b = e.target.closest('.schwimmfisch');
      if (b && !b.disabled) beiTipp(Number(b.dataset.i), b);
    };
  }

  /** Fisch schwimmt aus dem Schwarm an seine Stelle am Steg. */
  async schwimmHin(knopf, a) {
    const marke = this.fisch(a, { klasse: 'gefangen' });
    const von = knopf.getBoundingClientRect();
    const nach = marke.getBoundingClientRect();
    knopf.style.visibility = 'hidden';
    knopf.disabled = true;
    await marke.animate([
      { transform: `translate(calc(-50% + ${von.left - nach.left + (von.width - nach.width) / 2}px), ${von.top - nach.top}px)` },
      { transform: 'translate(-50%, 0)' },
    ], { duration: 800, easing: 'cubic-bezier(.4,0,.2,1)' }).finished;
  }
}
