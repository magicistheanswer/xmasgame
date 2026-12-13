# Übergabe: «Die grosse Bescherung»

Stand: 13.12.2026. Entstanden in einer Claude-Code-Cloud-Sitzung, weiter geht es lokal in VS Code.

## Worum es geht

Ein Weihnachts-Partyspiel für eine feste Runde von **6 Personen**, die jedes Jahr zusammen Weihnachten feiern. Gemeinsame Lieblingsfilme: *Kevin – Allein zu Haus / in New York*, *Schöne Bescherung* (Chevy Chase) und *Mr. Bean*. Gespielt wird am Weihnachtsabend, also bis spätestens **24.12.2026** fertig.

**Wichtig:** Die Filme dienen nur als Inspiration und Quiz-Thema. Figuren, Namen und Look der Filme werden nicht nachgebaut. Die Einbrecher (Bruno Brecheisen und Ferdi Fingerling), das Haus und die Fallen sind eigene Erfindungen.

## Was es schon gibt (v1, fertig und getestet)

- `index.html`: das ganze Spiel in einer Datei (HTML, CSS und JS inline, keine Abhängigkeiten ausser Google Fonts). Gespielt wird **an einem Bildschirm** (Laptop am Fernseher).
- Online als privates Claude-Artefakt: https://claude.ai/artifact/XvcLy2u7ncjjzk2isfZ8fQ (nur der Besitzer sieht es, bis er es teilt).
- Ein automatisierter Playwright-Durchlauf (Quiz → Shop → Einbruch → Ende) lief ohne JS-Fehler.

### Ablauf v1
1. **Start:** 2 bis 8 Namen (Standard 6), Anzahl Fragen 10/15/20/alle, optional eigene Familienfragen (eine pro Zeile: `Frage ; richtig ; falsch ; falsch ; falsch`).
2. **Akt 1, Quiz:** 35 Fragen (Zitat / Szene / Wissen), die Antworten werden pro Frage gemischt. Alle zeigen gleichzeitig 1–4 Finger, dann «Auflösen», dann tippt man an, wer richtig lag. Richtig gibt 10 Taler, schwere Fragen (`h:1`) 20. Startgeld 30 Taler.
3. **Akt 2, Shop:** Reihenfolge nach Talern (die meisten zuerst). 16 Fallen mit Preis, Schaden, Nutzungen (1 oder 2) und erlaubten Orten (`aussen`, `innen`, `tuer`, `treppe`, `alle`). Pro Zimmer haben 3 Fallen Platz, im Wohnzimmer 4. Die letzte Falle lässt sich zurücknehmen. Optional gibt es eine zweite Einkaufsrunde mit dem Restgeld.
4. **Einbruch:** Jeder Einbrecher wählt geheim und gewichtet eine von 4 Routen (Haustür, Hintertür, Kellerfenster, Dach), alle enden im Wohnzimmer. Die Fallen lösen beim Betreten aus. «Kleister» macht alle folgenden Fallen im selben Zimmer 50 % stärker. Wer auf 0 Nerven fällt, gibt auf. Wer das Wohnzimmer überlebt, klaut Geschenke. Die Animation läuft schneller oder lässt sich überspringen.
5. **Ende:** Punkte = Quiz-Taler + verursachter Schaden + Teambonus (40 bei 2 Gefangenen, 15 bei 1). Dazu die «Falle des Abends», die Routen werden aufgedeckt, und es gibt «Nochmal verteidigen».

### Code-Überblick (`index.html`)
- Daten oben im Script: `Q` (Fragen, `a[0]` ist immer richtig), `ROOMS` (Zimmer mit Box `b`, Mittelpunkt `c`, Tags, Kapazität), `ROUTES`, `TRAPS`, `BURG` (Einbrecher, Nerven = Anteil `f` an allen Talern).
- `house(opts)` zeichnet das SVG-Haus (Querschnitt 1000×640). Die Deko liegt in einer Gruppe mit `pointer-events="none"`, damit Klicks auf Zimmer ankommen.
- Bildschirme `vSetup`, `vQuiz`, `vPause`, `vShop`, `vHeist`, `vEnd`. `render()` tauscht `#app` aus. Klicks laufen über delegierte `data-act`.
- `runHeist()` ist die asynchrone Simulation mit `sleep()`, die Tempo und Überspringen berücksichtigt.
- Zustand `S` ist reines JSON. Auf claude.ai wird er über `window.claude.hot` gesichert, die Namen landen in `localStorage`.
- Bekannte Kleinigkeit: Auf schmalen Handys sind die Fallen-Labels im Haus klein (SVG skaliert).

## Was als Nächstes kommen soll: die Handy-Version (v2)

Wunsch: **Jeder spielt auf dem eigenen Smartphone**, auf dem Fernseher sieht man die Antworten live, und **jeder gestaltet sein eigenes Haus mit Fallen**.

### Empfohlene Architektur (Weg B, «Kahoot-Prinzip»)
- **Kleiner Node-Server** (z. B. Express + Socket.IO oder `ws`), der den Spielzustand hält. Der Server ist die Autorität: Punkte, Geld und Simulation werden dort berechnet.
- **Zwei Ansichten:**
  - 📺 `/tv` (Host): Raumcode und QR-Code, Lobby, Frage mit Countdown, Häkchen «hat geantwortet», Auflösung, Rangliste, Einbruch-Show. Steuert die Phasen.
  - 📱 `/` (Handy): Raumcode und Name eingeben, Antwortknöpfe, eigener Fallen-Shop, eigenes Haus bauen.
- **Ohne Login:** Beitreten per QR-Code. Bei einem Reconnect findet ein Token in `localStorage` den Spieler wieder.
- **Zuerst lokal im WLAN testen** (`npm start`, Handys rufen `http://<Laptop-IP>:3000` auf), danach gratis hosten (z. B. Render oder Fly.io, braucht WebSockets).
- Möglichst viel aus v1 wiederverwenden: Fragen, Fallen, Zimmer, Routen, das Haus-SVG und die Simulationslogik in gemeinsame Module auslagern.

Verworfen bzw. zurückgestellt (Weg A): die Live-Funktionen der Claude-Artefakte («room» und «db»). Sie würden verlangen, dass alle Handys bei claude.ai angemeldet und zum Artefakt eingeladen sind, was für einen Familienabend unpraktisch ist.

### Offene Entscheidungen (vor dem Bauen klären)
1. **Hausmodus:** Jeder verteidigt **sein eigenes Haus** (Einbrecher besuchen alle Häuser nacheinander, wer am meisten Schaden macht oder die Einbrecher stoppt, gewinnt)? Oder **ein gemeinsames Haus**, zu dem jeder Fallen beisteuert? Wunsch des Nutzers war «jeder sein eigenes Haus», das ist aber noch nicht bestätigt.
2. **Quiz-Wertung auf dem Handy:** nur richtig oder falsch, oder Zusatzpunkte für Tempo?
3. **Gleiche Routen für alle Häuser** (fairer Vergleich) oder zufällig pro Haus?
4. Sollen die bisherigen Ein-Bildschirm-Regeln (Finger zeigen) als Offline-Modus erhalten bleiben?

### Ideen-Parkplatz
- Fotos der 6 Personen als Spielfiguren oder Avatare.
- Mehr Fragen, Familien-Insider-Runde, Pantomime-Runde im Stil von Mr. Bean.
- Film-Bingo für den Filmabend.

## Hinweise zur Zusammenarbeit
- Sprache: Deutsch (Schweiz, «ss» statt «ß»).
- Quiz-Fakten nur aufnehmen, wenn sie sicher stimmen. Zitate stehen bewusst im englischen Original, weil die deutschen Synchron-Wortlaute unsicher sind.
- Repository: https://github.com/magicistheanswer/xmasgame (Branch `main`).
