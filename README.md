# Die grosse Bescherung

Ein Weihnachts-Partyspiel für 1 bis 8 Personen. Jede Person spielt auf dem eigenen Handy, der Fernseher zeigt Fragen, Antworten und die Einbruch-Show.

1. **Quiz:** Filmzitate und Szenen aus Weihnachtskomödien sowie Fragen rund um Weihnachten. Antworten auf dem Handy. Richtig gibt 10 Taler (schwere Fragen 20), dazu bis zu 5 Taler Tempobonus.
2. **Haus bauen:** Mit den Talern kauft jede Person Fallen und stellt sie auf dem Handy in ihr **eigenes Haus**.
3. **Einbruch:** Bruno und Ferdi brechen in jedes Haus ein, überall auf den gleichen geheimen Wegen, und stopfen Wertsachen in ihre Säcke. Wer gefangen wird, lässt den Sack fallen. Auf dem Fernseher läuft das als 3D-Puppenhaus. Wer gerade dran ist, greift mit drei Jokern vom Handy live ein: 💡 Licht an, 🐕 Hund bellt, 🚪 Tür zuknallen. Punkte = Quiz-Taler + Schaden + Wert der geretteten Sachen.

## Starten (lokal im WLAN)

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

```
npm install
npm start
```

- **Fernseher/Laptop:** `http://localhost:3000/tv` öffnen (Vollbild mit F11).
- **Handys:** QR-Code auf dem Fernseher scannen. Die Handys müssen im **gleichen WLAN** sein wie der Laptop.
- Fragt Windows beim ersten Start nach der Firewall, «Private Netzwerke» erlauben, sonst kommen die Handys nicht durch.
- Wer die Verbindung verliert oder die Seite neu lädt, ist automatisch wieder drin.

## Ton und Effekte

- «Ton an» auf dem Fernseher schaltet Musik und Geräusche ein (alles im Browser erzeugt, keine Audiodateien).
- Ruckelt die 3D-Show, schaltet sie den Leuchteffekt selbst ab. Von Hand: `/tv?fx=aus` (aus) oder `/tv?fx=hoch` (immer an).

## Testmodus

In der Lobby auf dem Fernseher unter «Testmodus»:
- **+3 Testspieler:** Bots, die Fragen beantworten und ihr Haus selbst bauen. So lässt sich auch allein mit mehreren Häusern testen.
- **Quiz überspringen:** Alle bekommen 100–180 Taler, und es geht direkt zum Hausbau.
- **Fallen-Galerie** (`/galerie`): jede Fallen-Animation einzeln abspielen, dazu Beute, Aufgeben und Entkommen.

## Klassische Version (ein Bildschirm, ohne Handys)

`public/classic.html` per Doppelklick öffnen oder bei laufendem Server `http://localhost:3000/classic`. Dort zeigen alle die Antwort mit 1–4 Fingern.

## Eigene Fragen

Auf dem Fernseher in der Lobby unter «Eigene Familienfragen hinzufügen», eine Frage pro Zeile:
`Frage ; richtige Antwort ; falsch ; falsch ; falsch`

## Test

`npm test` spielt mit einem simulierten Fernseher und drei Handys ein ganzes Spiel durch.

## Aufbau

| Datei | Inhalt |
|---|---|
| `server.js` | Node-Server: Räume, Regeln, Wertung, Simulation (WebSocket unter `/ws`) |
| `shared/data.js` | Fragen, Zimmer, Routen, Fallen, Einbrecher, Regel-Konstanten |
| `shared/sim.js` | Einbruch-Simulation, Schritt für Schritt (`HouseSim`), damit die Joker live eingreifen können |
| `shared/house.js` | Haus-SVG (2D) für Handy, Pause und als Rückfall ohne WebGL |
| `public/house3d.js` | 3D-Puppenhaus für die Einbruch-Show (Three.js, lokal aus `node_modules` unter `/vendor/`) |
| `public/tv.html`, `tv.js` | Fernseher-Ansicht (Host) |
| `public/index.html`, `phone.js` | Handy-Ansicht |
| `public/classic.html` | v1, ein Bildschirm, unverändert |
