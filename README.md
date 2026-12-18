# TeamStimme 🗳️

Slackbot für Team-Abstimmungen direkt im Channel.

![TeamStimme Logo](assets/teamstimme-logo.svg)

## Funktionen

- Abstimmung per Slash-Command `/teamstimme` erstellen
- Titel und Beschreibung frei wählbar
- Bis zu **50 Antwortmöglichkeiten** (eine pro Zeile)
- Drei Abstimmungsmodi:
  - **Nur eine Antwort** pro Person
  - **Mehrfachauswahl** (an-/abwählbar)
  - **Begrenzte Anzahl** pro Person (z. B. Mitbringliste: max. 3 Beiträge)
- Ergebnisse jederzeit per Klick abrufbar

## Setup

1. Slack-App auf [api.slack.com/apps](https://api.slack.com/apps) anlegen
2. **Socket Mode** aktivieren und App-Level-Token (`xapp-...`) generieren
3. Bot-Scopes: `commands`, `chat:write`
4. Slash-Command `/teamstimme` anlegen
5. `.env` aus `.env.example` befüllen:

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_SIGNING_SECRET=...
SLACK_APP_TOKEN=xapp-...
```

6. Starten:

```bash
npm install
npm start
```

## Deployment (Railway / Render)

Das Repo enthält fertige Configs: `railway.json` für Railway, `render.yaml` für Render.

1. Repo mit Railway oder Render verbinden
2. Umgebungsvariablen setzen: `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`, `SLACK_APP_TOKEN`
3. Deployen – die App hört auf dem von der Plattform gesetzten `PORT`

## Verwendung

```
/teamstimme
```

Modal ausfüllen und auf **Erstellen** klicken – die Abstimmung erscheint im Channel.
