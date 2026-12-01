# Eselsbrücke

Kleine, ruhige Lernspiele für die Schule – gemacht für ein Kind in der 6. Klasse (NRW), gespielt auf dem iPad.

Kein Zeitdruck, keine Leben, keine Ranglisten. Jedes Spiel soll ein Thema **anschaulich** machen,
nicht bloß abfragen. Als Belohnung wird ein kleiner Ort auf der Insel nach und nach gemütlicher.

## Die Insel

| Ort | Fach | Thema | Stand |
| --- | --- | --- | --- |
| 🚂 Satzbahnhof | Deutsch | Wortarten und Satzglieder | spielbar |
| 🎣 Angelsteg | Mathe | Brüche, Dezimalzahlen und Prozent am Zahlenstrahl: Zielwurf, neue Namen, ordnen, addieren | spielbar |
| 🌱 Schrebergarten | Mathe | Größen umrechnen (Länge, Fläche, Volumen, Masse, Zeit), Fläche und Umfang, vergleichen | spielbar |
| 🫖 Teestube | Englisch | Vokabeln schreiben mit Karteikasten | spielbar |

### Satzbahnhof

- **Gleis 1 – Verladestation (Wortarten):** Die Wörter eines Satzes stehen als Kisten auf dem Bahnsteig
  und müssen in den Wagen ihrer Wortart. Bei Fehlern erinnert Emil, der Esel, an die passende Probe
  (Artikelprobe, Steigern, Beugen …). Drei Stufen.
- **Gleis 2 – Rangierbahnhof (Satzglieder):** Wörter, die zusammengehören, werden aneinandergekoppelt.
  Bei der **Umstellprobe** rangiert der Zug wirklich um – und man hört (Vorlesen) und sieht,
  ob der Satz noch richtig klingt. Danach die **Frageprobe**: Man stellt jedem Wagen eine Frage
  („Wo schläft der alte Hund?“) und bemalt ihn in der Farbe seines Satzglieds. Zwei Stufen.

### Angelsteg

Der Steg ist ein Zahlenstrahl von 0 bis 1 (oder 2), seine Planken sind die Einteilung: Halbe, Viertel,
Zehntel … Emil angelt vom Ufer aus. Die Aufgaben werden zufällig erzeugt, je drei Stufen:

- **Zielwurf:** Den Schwimmer genau dorthin ziehen, wo 3/4, 0,35 oder 60 % schwimmt. Nach dem Fang zeigt der
  Fisch alle seine Namen (3/4 = 0,75 = 75 %). In Stufe 3 passen die Planken nicht zur Zahl – erweitern!
- **Neue Namen:** Erweitern, kürzen, in Dezimalzahl, Prozent oder Bruch umwandeln. Der Fisch bleibt an
  seiner Stelle, nur die Planken werden fein- oder grobgesägt.
- **Wettangeln:** Fische mit gemischten Schreibweisen der Größe nach fangen.
- **Lange Leine:** Zwei Leinen hintereinander addieren. Erst Planken finden, an denen beide genau
  enden (gemeinsamer Nenner), dann den Schwimmer ans Ende setzen.

### Schrebergarten

Längen, Flächen, Volumen, Massen und Zeit – welche geübt werden, wählt man auf dem Startbildschirm.
Die Aufgaben werden zufällig erzeugt, je drei Stufen:

- **Kommakäfer:** Umrechnen mit der Einheitentafel. Die Zahl steht in der Tafel, ein Marienkäfer sitzt
  als Komma hinter der Einheit. Nach der Antwort krabbelt er in die neue Einheit, und fehlende Nullen
  wachsen nach. Typische Fehler (z. B. 3 m² 5 dm² = 3,5 m²) bekommen eine eigene Erklärung.
  Bei der Zeit gibt es keine Kommatafel – dort zeigen Balken, dass eine Stunde 60 Minuten hat.
- **Beete vermessen:** Fläche und Umfang von Rechtecken. Erst Platten zählen, dann rechnen, dann mit
  gemischten Einheiten und Gärten in Ar. Bei der Fläche wachsen Pflanzen Reihe für Reihe, beim Umfang
  wird der Zaun gezogen.
- **Erntewaage:** Welche Menge ist größer? Die Waage kippt. In Stufe 3 kommen vier Kisten der Größe nach ins Regal.

### Teestube

Vokabeln werden immer selbst geschrieben – die Rechtschreibung soll hängen bleiben. Abfragen:
Deutsch → Englisch, Englisch → Deutsch, Lückensätze und ein gemischter Probetest.

- Bei einem kleinen Fehler zeigt die Karteikarte Buchstabe für Buchstabe, was falsch war, was fehlte
  und was zu viel war.
- Danach **anschauen, abdecken, schreiben, prüfen**: Das richtige Wort steht da und wird abgedeckt,
  sobald man tippt. Später in der Runde kommt es noch einmal aus dem Kopf dran.
- Ein Karteikasten aus fünf Teedosen merkt sich, welche Wörter sitzen; wackelige kommen öfter.
- Am Ende stehen die kniffligen Wörter in einer Liste und lassen sich gleich noch einmal üben.

## Ausprobieren

Keine Installation nötig – es ist reines HTML, CSS und JavaScript ohne Build-Schritt.

```bash
npm start            # startet einen kleinen Server auf http://localhost:8642
npm test             # Logik-Tests und Prüfung aller Inhaltsdateien
```

(`npm start` braucht nur Python 3; jeder andere statische Server geht auch.)

Auf dem iPad: Seite in Safari öffnen → Teilen → **Zum Home-Bildschirm**. Dann startet sie wie eine App,
im Vollbild und auch offline. Der Fortschritt wird nur auf dem Gerät gespeichert.

## Neue Inhalte

Die Spiele und ihre Inhalte sind getrennt. Neue Sätze kommen als JSON-Datei nach `inhalte/deutsch/`
und werden in `inhalte/deutsch/index.json` eingetragen. Das Format steht in [INHALTE.md](INHALTE.md).

Wichtig: Das Repository ist öffentlich. Aufgaben aus Schulbüchern werden deshalb **nicht abgeschrieben** –
wir nehmen Thema und Wortschatz einer Buchseite und schreiben eigene Sätze dazu.

## Aufbau

```
index.html               Insel (Startseite)
assets/                  gemeinsame Gestaltung, Speicher, Klänge, Vorlesen, Icons
satzbahnhof/             das Deutsch-Spiel
  logik.js               reine Spiellogik (getestet)
  wortarten.js           Gleis 1
  satzglieder.js         Gleis 2
angelsteg/               Mathe: Brüche, Dezimalzahlen, Prozent
schrebergarten/          Mathe: Größen, Fläche und Umfang
teestube/                Englisch: Vokabeln
inhalte/                 Sätze und Vokabeln als JSON
tests/                   Tests mit node:test
tools/pruefe-inhalte.mjs prüft alle Inhaltsdateien
sw.js                    Offline-Unterstützung
```

## Lizenz

[MIT](LICENSE)
