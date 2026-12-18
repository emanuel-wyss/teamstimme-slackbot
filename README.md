# TeamStimme 🗳️

Slack bot for team polls, right inside your channel.

![TeamStimme Logo](assets/teamstimme-logo.svg)

## Features

- Create a poll via the `/teamstimme` slash command
- Custom title and description
- Up to **50 answer options** (one per line)
- Three voting modes:
  - **Single choice** per person
  - **Multiple choice** (toggle on/off)
  - **Limited number** per person (e.g. a bring-along list: max. 3 items)
- Results available anytime with one click

## Setup

1. Create a Slack app at [api.slack.com/apps](https://api.slack.com/apps)
2. Enable **Socket Mode** and generate an app-level token (`xapp-...`)
3. Bot scopes: `commands`, `chat:write`
4. Add the `/teamstimme` slash command
5. Fill in `.env` based on `.env.example`:

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_SIGNING_SECRET=...
SLACK_APP_TOKEN=xapp-...
```

6. Start:

```bash
npm install
npm start
```

## Deployment (Railway / Render)

The repo ships ready-made configs: `railway.json` for Railway, `render.yaml` for Render.

1. Connect the repo to Railway or Render
2. Set the environment variables: `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`, `SLACK_APP_TOKEN`
3. Deploy – the app listens on the platform-provided `PORT`

## Usage

```
/teamstimme
```

Fill in the modal and click **Erstellen** – the poll appears in the channel.
