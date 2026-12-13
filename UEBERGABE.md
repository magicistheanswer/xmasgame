# Übergabe: «Die grosse Bescherung»

Stand: 13.12.2026. v1 entstand in einer Claude-Code-Cloud-Sitzung, v2 (Handy-Version) lokal in VS Code.

## Worum es geht

Ein Weihnachts-Partyspiel für eine feste Runde von **6 Personen**, die jedes Jahr zusammen Weihnachten feiern. Gemeinsame Lieblingsfilme: *Kevin – Allein zu Haus / in New York*, *Schöne Bescherung* (Chevy Chase) und *Mr. Bean*. Gespielt wird am Weihnachtsabend, also bis spätestens **24.12.2026** fertig.

**Wichtig:** Die Filme dienen nur als Inspiration und Quiz-Thema. Figuren, Namen und Look der Filme werden nicht nachgebaut. Die Einbrecher (Bruno Brecheisen und Ferdi Fingerling), das Haus und die Fallen sind eigene Erfindungen.

## v1: Ein-Bildschirm-Version (fertig und getestet)

- `public/classic.html` (früher `index.html`): das ganze Spiel in einer Datei (HTML, CSS und JS inline, keine Abhängigkeiten ausser Google Fonts). Gespielt wird **an einem Bildschirm** (Laptop am Fernseher).
- Online als privates Claude-Artefakt: https://claude.ai/artifact/XvcLy2u7ncjjzk2isfZ8fQ (nur der Besitzer sieht es, bis er es teilt).
- Ein automatisierter Playwright-Durchlauf (Quiz → Shop → Einbruch → Ende) lief ohne JS-Fehler.

### Ablauf v1
1. **Start:** 2 bis 8 Namen (Standard 6), Anzahl Fragen 10/15/20/alle, optional eigene Familienfragen (eine pro Zeile: `Frage ; richtig ; falsch ; falsch ; falsch`).
2. **Akt 1, Quiz:** inzwischen 58 Fragen (Zitat / Szene / Wissen / Weihnachten), die Antworten werden pro Frage gemischt. Alle zeigen gleichzeitig 1–4 Finger, dann «Auflösen», dann tippt man an, wer richtig lag. Richtig gibt 10 Taler, schwere Fragen (`h:1`) 20. Startgeld 30 Taler.
3. **Akt 2, Shop:** Reihenfolge nach Talern (die meisten zuerst). 16 Fallen mit Preis, Schaden, Nutzungen (1 oder 2) und erlaubten Orten (`aussen`, `innen`, `tuer`, `treppe`, `alle`). Pro Zimmer haben 3 Fallen Platz, im Wohnzimmer 4. Die letzte Falle lässt sich zurücknehmen. Optional gibt es eine zweite Einkaufsrunde mit dem Restgeld.
4. **Einbruch:** Jeder Einbrecher wählt geheim und gewichtet eine von 4 Routen (Haustür, Hintertür, Kellerfenster, Dach), alle enden im Wohnzimmer. Die Fallen lösen beim Betreten aus. «Kleister» macht alle folgenden Fallen im selben Zimmer 50 % stärker. Wer auf 0 Nerven fällt, gibt auf. Wer das Wohnzimmer überlebt, klaut Geschenke. Die Animation läuft schneller oder lässt sich überspringen.
5. **Ende:** Punkte = Quiz-Taler + verursachter Schaden + Teambonus (40 bei 2 Gefangenen, 15 bei 1). Dazu die «Falle des Abends», die Routen werden aufgedeckt, und es gibt «Nochmal verteidigen».

### Code-Überblick v1 (`public/classic.html`)
- Daten oben im Script: `Q` (Fragen, `a[0]` ist immer richtig), `ROOMS` (Zimmer mit Box `b`, Mittelpunkt `c`, Tags, Kapazität), `ROUTES`, `TRAPS`, `BURG` (Einbrecher, Nerven = Anteil `f` an allen Talern).
- `house(opts)` zeichnet das SVG-Haus (Querschnitt 1000×640). Die Deko liegt in einer Gruppe mit `pointer-events="none"`, damit Klicks auf Zimmer ankommen.
- Bildschirme `vSetup`, `vQuiz`, `vPause`, `vShop`, `vHeist`, `vEnd`. `render()` tauscht `#app` aus. Klicks laufen über delegierte `data-act`.
- `runHeist()` ist die asynchrone Simulation mit `sleep()`, die Tempo und Überspringen berücksichtigt.
- Zustand `S` ist reines JSON. Auf claude.ai wird er über `window.claude.hot` gesichert, die Namen landen in `localStorage`.
- Bekannte Kleinigkeit: Auf schmalen Handys sind die Fallen-Labels im Haus klein (SVG skaliert).

## Handy-Version (v2, gebaut am 13.12.2026)

Jede Person spielt auf dem eigenen Handy, der Fernseher zeigt alles live, und jede Person baut **ihr eigenes Haus**. Architektur wie geplant («Kahoot-Prinzip», Weg B): kleiner Node-Server mit `ws` und `qrcode`, der Server ist die Autorität. Kein Login, Beitritt per QR-Code, Reconnect per Token in `localStorage`.

### Entscheidungen (vom Nutzer bestätigt)
1. **Eigenes Haus** pro Person. Die Einbrecher besuchen alle Häuser nacheinander (wenigste Quiz-Taler zuerst, Quiz-Sieger zum Schluss).
2. **Quiz-Wertung mit Tempobonus:** richtig 10 Taler (schwer 20) + bis zu 5 Taler, je schneller. Früh auflösen, sobald alle (online) geantwortet haben.
3. **Gleiche Routen für alle Häuser** (fairer Vergleich), erst am Ende auf den Handys aufgedeckt.
4. **v1 bleibt** als Offline-Modus: `public/classic.html` (Doppelklick) bzw. `/classic`.

### Regeln v2
- Nerven pro Haus: Anteil `fh` am **durchschnittlichen** Startgeld aller Häuser (Bruno 0.42, min. 35; Ferdi 0.30, min. 25). Damit ist es in allen Häusern gleich schwer.
- Punkte = Quiz-Taler (inkl. 30 Startgeld) + Schaden im eigenen Haus + Wert der geretteten Sachen (ersetzt seit dem 13.12. den früheren Bonus 40/15, Entscheid des Nutzers).
- **Beute:** `LOOT` in `shared/data.js` legt Wertsachen pro Zimmer fest (zusammen 64 Punkte): Skijacke (Eingang), Silberbesteck (Küche), E-Bike (Keller), Grossmutters Schmuck (Dachboden), Spielkonsole (Kinderzimmer), 2× Geschenke und Fernseher (Wohnzimmer). Wer ein Zimmer übersteht, steckt eine Sache ein, im Wohnzimmer zwei (`GRAB`). Gefangene lassen den Sack fallen (alles gerettet), Entkommene nehmen die Beute mit.
- **3D-Show:** Am Fernseher läuft der Einbruch als 3D-Puppenhaus (`public/house3d.js`, Three.js 0.187 aus `node_modules`, ausgeliefert unter `/vendor/`). Die Kamera folgt den Einbrechern, Säcke wachsen mit der Beute. Ohne WebGL fällt die Show automatisch aufs 2D-Haus zurück. **Fallen-Animationen:** Jede der 16 Fallen hat in `ANIM` (in `public/house3d.js`) eine eigene kurze Szene (Murmeln rollen, Bowlingkugel poltert, Farbeimer und Bügeleisen schwingen an der Schnur, Wasserbombe platscht …), dazu Partikel (`burst`), Sterne um den Kopf (`stars`) und eine Nahaufnahme der Kamera. Jede Animation ruft `c.impact()` im Moment des Aufpralls auf (Schadenszahl, Ton, Lebensleiste). Bleibende Spuren (`PERSIST`): Kleister macht den Mantel weiss mit Federn, der Farbeimer färbt ihn, die Lichterkette blinkt weiter am Bauch. Bei «Überspringen» laufen keine Animationen, die Spuren werden trotzdem gesetzt. Das Handy bleibt beim 2D-Plan (Entscheid des Nutzers: 3D nur am Fernseher).
- **Live-Joker (seit 13.12.):** Während das eigene Haus am Fernseher läuft, hat die Besitzerin oder der Besitzer drei Knöpfe auf dem Handy, jeder einmal pro Haus: 💡 **Licht an** (beide aktiven Einbrecher −6), 🐕 **Hund bellt** (wer als Nächstes dran ist, weicht ein Zimmer zurück und läuft nochmal durch die Fallen dort, die noch Nutzungen haben; steht er im ersten Zimmer, zögert er nur und verliert seinen Zug), 🚪 **Tür zuknallen** (wer den Geschenken am nächsten ist, −10; bei Gleichstand Zufall). Joker-Schaden zählt zum Schaden des Hauses. Joker gehen erst, wenn der Fernseher den ersten Schritt abgeholt hat (nach der Kamerafahrt). Bots setzen ihre Joker zufällig ein (30 % pro Schritt).
- Fallen lassen sich beim Bauen einzeln wieder verkaufen (volle Rückerstattung). Kauf/Verkauf setzt «Fertig» zurück.
- Mitmachen geht bis zum Ende des Quiz (Spätzünder starten mit 30 Talern), danach nicht mehr. Max. 8 Personen.
- «Nochmal bauen» gibt allen ihre Quiz-Taler zurück, neue Routen. «Neues Spiel» geht mit denselben Leuten zurück in die Lobby.

### Code-Überblick v2
- `shared/data.js`: Daten aus v1 plus Regel-Konstanten (`START_MONEY`, `SPEED_BONUS`, `hpFor`, `LOOT`, `JOKERS`). UMD, läuft in Node und im Browser (`window.G`).
- `shared/sim.js`: `HouseSim` rechnet ein Haus **Schritt für Schritt** (`step()`: ein Einbrecher betritt ein Zimmer; pro Runde zufällige Reihenfolge), `joker(kind)` greift live ein, `result()` liefert `{dmg, caught, escaped, best, stolen, saved}`. Ereignisse: `enter` (mit `back` nach dem Hund), `hit`, `grab`, `out` (mit `dropped`), `win` (mit `loot`), `joker` (mit `kind`, `by`), `scare`, `door`, `retreat`, `hesitate`, `done` (am Server mit `result`). `simulateHouse(...)` rechnet ein Haus ohne Joker durch. Seeded Zufall (mulberry32).
- `shared/house.js`: `HOUSE.house({hl, full, traps, color, tokens})`, Pillen tragen `data-pill` (zum Ausgrauen verbrauchter Fallen).
- `server.js`: statische Dateien, `/api/info` (LAN-IP für den QR-Code), `/api/qr?u=` (QR als SVG), WebSocket `/ws`. Räume mit 4-Buchstaben-Code im Speicher (kein Speichern auf Platte; ein Server-Neustart beendet laufende Spiele). Jede Verbindung bekommt eine eigene Sicht (`viewFor`): Die richtige Antwort ist vor der Auflösung nicht drin, fremde Häuser und Routen sehen Handys nicht, das eigene Ergebnis erst, wenn der Fernseher das Haus gezeigt hat.
- Phasen: `lobby → question ⇄ reveal → pause → build → heist → end`. Der Fernseher steuert (`start`, `reveal`, `next`, `endquiz`, `build`, `heist`, `show`, `step`, `finish`, `retry`, `new`, `kick`, `settings`, `testbots`, `skipquiz`), die Handys senden `join`, `answer`, `buy`, `sell`, `ready`, `joker`.
- **Live-Einbruch am Server:** Nichts ist vorberechnet. `show i` startet Haus i frisch (übersprungene Häuser werden fertig gerechnet; nach einem Neuladen des Fernsehers beginnt das Haus von vorn, Joker gibt es dann wieder). `step {i, from}` holt den nächsten Schritt; `h.log[i]` speichert alle Pakete (Schritte und Joker), damit ein Fernseher, der hinterherhinkt, fehlende Pakete nochmal bekommt statt neuer Schritte. Der Server schickt `{t:'events', i, from, batches}` nur an Fernseher. Weil erst gerechnet wird, wenn der Fernseher die letzte Animation fertig hat, wirkt ein Joker genau in dem Moment, in dem er gedrückt wird. `finish` rechnet alle restlichen Häuser fertig.
- `public/tv.js`: Die Einbruch-Show (`playHeist`) holt die Ereignisse live ab (`FEED`, `nextEvent`, nach 4 s ohne Antwort fragt sie nochmal) und spielt sie ab, mit «Schneller», «Haus überspringen», «Alles überspringen» (schickt direkt `finish`). Joker erscheinen als gelbes Banner, im 3D-Haus mit eigenen Szenen (`lights`, `dog`, `door`, `jolt`, `hesitate` in `house3d.js`) und Klängen (`joker`, `lightswitch`, `bark`, `slam`, `gasp`).
- `public/phone.js`: Beitreten, Antwortknöpfe (A–D mit Farbe), Fallen-Shop mit Haus zum Antippen **und** Zimmerknöpfen (grössere Ziele als das SVG), Wake Lock gegen Standby. Beim Einbruch drei grosse Joker-Knöpfe (reagieren schon beim Antippen, `pointerdown`); das Handy vibriert, wenn das eigene Haus beginnt. Gleiche Bildschirme werden nicht neu aufgebaut, damit kein Fingertipp verloren geht.
- `test/flow.test.js` (`npm test`): ganzer Durchlauf mit Fernseher + 3 simulierten Handys, inkl. Regelverstössen, Reconnect, Spoiler-Schutz und Wertung. Zusätzlich lief ein Browser-Durchlauf (Playwright mit Chrome, 1 TV + 3 Handys) ohne JS-Fehler.

### Atmosphäre
- **Klänge** (`public/sound.js`, `window.SFX`): alles im Browser erzeugt (Web Audio), keine Audiodateien. Pro Falle ein Start- und ein Aufprall-Klang (`TRAP_START`, `TRAP_HIT`), dazu Klänge für Schritte, Beute, Aufgeben, Entkommen, Antworten, Auflösung und eine Fanfare am Ende. Musik: «Jingle Bells» (Volkslied von 1857) als Spieluhr in Lobby, Pause, Bauphase und Schlussbild. Eingeschaltet wird alles über «Ton an» (Browser verlangen dafür einen Klick).
- **Leuchteffekt:** Bloom (`UnrealBloomPass` aus `three/addons`, ausgeliefert unter `/vendor/addons/`). Misst das 3D-Haus in den Sekunden 1–4 unter 28 Bilder pro Sekunde, schaltet es Bloom ab und senkt die Auflösung für den Rest des Abends. Adresszusatz `?fx=aus` schaltet die Effekte ab, `?fx=hoch` lässt sie immer an (z. B. `/tv?fx=aus`).
- **Kamerafahrt:** Vor jedem Haus schwenkt die Kamera von schräg oben links ums Haus nach vorne (`intro`, 3,4 s, bei «Überspringen» ausgelassen).

### Testmodus
- Fernseher-Lobby, Bereich «Testmodus»: `testbots` fügt Bots hinzu (`p.bot`, kein Socket, gelten als online). Bots antworten nach 1,2 s bis 60 % der Fragezeit, etwa jedes zweite Mal richtig (`botsAnswer`), und kaufen beim Bauen zufällig Fallen, bis das Geld reicht (`botBuild`). `skipquiz` geht aus Lobby oder Quiz direkt zum Bauen und gibt allen 100–180 Taler.
- `/galerie` (`public/galerie.html`): eigenständige Seite mit dem 3D-Haus, alle 16 Fallen und die 3 Joker per Knopf, Tempo (Zeitlupe/Normal/Schnell), Beute, Aufgeben, Entkommen, Zurücksetzen.

### Noch offen / nächste Schritte
- **Generalprobe mit echten Handys** im WLAN (Firewall-Freigabe unter Windows nötig).
- **Balancing** nach der Probe: Quiz-Taler wiegen in der Wertung schwerer als der Schaden (der Schaden ist durch die Nerven gedeckelt). Stellschrauben: `fh` in `BURG`, Werte in `LOOT`, `GRAB`, `SPEED_BONUS`.
- Optional **hosten** (Render oder Fly.io, braucht WebSockets), falls nicht alle im selben WLAN sind. `PORT` wird aus der Umgebung gelesen.
- Auf schmalen Handys sind die Fallen-Labels im Haus klein; die Zimmerknöpfe und die Liste «Dein Haus» gleichen das aus.

### Ideen-Parkplatz
- Fotos der 6 Personen als Spielfiguren oder Avatare.
- Mehr Fragen, Familien-Insider-Runde, Pantomime-Runde im Stil von Mr. Bean.
- Film-Bingo für den Filmabend.

## Hinweise zur Zusammenarbeit
- Sprache: Deutsch (Schweiz, «ss» statt «ß»).
- Quiz-Fakten nur aufnehmen, wenn sie sicher stimmen. Zitate stehen auf Deutsch und sind als «Zitat (sinngemäss)» markiert, weil der genaue Wortlaut der deutschen Synchronfassung nicht belegt ist (Wunsch des Nutzers: nur deutsche Zitate).
- Fragenkatalog: `Q` in `shared/data.js` ist die Quelle. `public/classic.html` hat eine Kopie davon; bei Änderungen den Block `const Q=[ … ];` dorthin übernehmen.
- Repository: https://github.com/magicistheanswer/xmasgame (Branch `main`).
