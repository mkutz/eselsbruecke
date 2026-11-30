# Inhalte schreiben

## Deutsch: Sätze für den Satzbahnhof

Eine Datei in `inhalte/deutsch/` enthält eine Sammlung von Sätzen. Damit sie geladen wird,
muss ihr Name in `inhalte/deutsch/index.json` stehen. Auf dem Startbildschirm des Satzbahnhofs
kann man unter „Welche Sätze fahren mit?“ einzelne Sammlungen ein- und ausschalten.

```json
{
  "titel": "Deutschbuch S. 112: Satzglieder",
  "quelle": "Eigene Sätze zum Thema der Buchseite",
  "saetze": [
    { "glieder": [
      { "rolle": "Subjekt", "woerter": ["Der/Art", "alte/Adj", "Hund/N"] },
      { "rolle": "Prädikat", "woerter": ["schläft/V"] },
      { "rolle": "Ort", "frage": "Wo", "woerter": ["unter/Präp", "dem/Art", "Tisch/N"] }
    ] }
  ]
}
```

Ein Satz besteht aus seinen **Satzgliedern** in der richtigen Reihenfolge. Jedes Wort steht als
`"Text/Wortart"`. Am Ende steht automatisch ein Punkt; ein anderes Satzzeichen geht mit `"zeichen": "!"`.

### Wortarten

| Kürzel | Wortart |
| --- | --- |
| `N` | Nomen (auch Namen) |
| `V` | Verb |
| `Adj` | Adjektiv (auch wenn es als „wie?“ beim Verb steht: *laut*, *schnell*) |
| `Art` | Artikel |
| `Pron` | Pronomen (Personal- und Possessivpronomen) |
| `Präp` | Präposition (auch verschmolzen: *im*, *am*, *zum*) |
| `Konj` | Konjunktion |
| `Adv` | Adverb |

Auf Gleis 1 zeigt jede Stufe nur Sätze, in denen ihre neuen Wortarten vorkommen. Für Stufe 3 braucht
es also Sätze mit Präpositionen, Konjunktionen oder Adverbien (*heute, dort, gern, sehr, draußen*).

### Satzglieder

| Rolle | Frage |
| --- | --- |
| `Subjekt` | Wer oder was? |
| `Prädikat` | Was tut …? |
| `Akkusativobjekt` | Wen oder was? |
| `Dativobjekt` | Wem? |
| `Zeit` | Wann? |
| `Ort` | Wo? / Wohin? / Woher? – das passende Fragewort mit `"frage": "Wohin"` angeben |
| `ArtUndWeise` | Wie? |
| `Grund` | Warum? |

### Worauf achten

- **Prädikat an zweiter Stelle** (normaler Aussagesatz), und nur ein Verb – also keine zweiteiligen
  Prädikate wie „hat … gespielt“ oder „ruft … an“. Solche Sätze bekommen `"nur": "wortarten"`
  und erscheinen dann nur auf Gleis 1.
- **Subjekt in der 3. Person.** Bei einem Subjekt im Plural braucht das Prädikat
  `"frageVerb"` mit der Einzahl-Form, damit die Frage stimmt: „Die Kinder *danken* …“ →
  `"frageVerb": "dankt"` → „Wer oder was *dankt* dem Busfahrer?“
- **Eindeutige Wörter wählen.** Wörter, bei denen selbst Erwachsene über die Wortart streiten
  (*nicht*, *viel*, *zwei*), lieber vermeiden.
- **Nichts aus dem Schulbuch abschreiben** – das Repository ist öffentlich. Eigene Sätze zum
  gleichen Thema und mit ähnlichem Wortschatz sind genauso gut.

Nach dem Bearbeiten prüfen:

```bash
npm test
```

## Englisch: Vokabeln für die Teestube

Eine Datei in `inhalte/englisch/` ist eine Einheit (z. B. eine Unit aus dem Buch) und muss in
`inhalte/englisch/index.json` stehen.

```json
{
  "titel": "Unit 2: At school",
  "woerter": [
    { "en": "to share", "de": "(sich etwas) teilen; aufteilen", "satz": "Let's {share} the big muffin." },
    { "en": "film; movie", "de": "der Film" },
    { "en": "Wednesday", "de": "(der) Mittwoch", "hinweis": "Wochentage schreibt man groß" }
  ]
}
```

- **Mehrere richtige Antworten** mit Semikolon trennen: `"film; movie"`.
- **Klammern sind freiwillig:** `(sich etwas) teilen` gilt als „sich etwas teilen“ und als „teilen“.
  Deutsche Artikel sind beim Antworten immer freiwillig.
- **Verben mit „to“** eintragen wie im Buch. Fehlt das „to“ in der Antwort, zählt sie trotzdem, mit Hinweis.
- **Lückensatz** (freiwillig): das gesuchte Wort in `{geschweifte Klammern}`, auch gebeugt (`She {goes} …`).
- Großschreibung zählt im Englischen (*Wednesday*, *I*), im Deutschen nicht.
