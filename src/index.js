require('dotenv').config();
const { App } = require('@slack/bolt');
const {
  parseOptions,
  buildPollModal,
  createPoll,
  buildPollMessage,
  recordVote,
  buildResultsText,
} = require('./polls');
const { polls } = require('./store');

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
  port: Number(process.env.PORT) || 3000,
});

app.command('/teamstimme', async ({ command, ack, client }) => {
  await ack();
  await client.views.open({
    trigger_id: command.trigger_id,
    view: buildPollModal(command.channel_id),
  });
});

app.view('poll_modal', async ({ ack, body, view, client }) => {
  const values = view.state.values;
  const title = values.title_block.title.value.trim();
  const description = (values.description_block.description.value || '').trim();
  const mode = values.mode_block.mode.selected_option.value;
  const optionsRaw = values.options_block.options.value;
  const maxRaw = (values.max_block.max_selections.value || '').trim();

  const errors = {};
  if (!title) errors.title_block = { title: 'Titel darf nicht leer sein.' };

  const parsed = parseOptions(optionsRaw);
  if (parsed.error) errors.options_block = { options: parsed.error };

  let maxSelections = null;
  if (mode === 'limited') {
    maxSelections = Number(maxRaw);
    if (!Number.isInteger(maxSelections) || maxSelections < 1 || maxSelections > parsed.options.length) {
      errors.max_block = { max_selections: 'Ganze Zahl zwischen 1 und Anzahl Optionen.' };
    }
  }

  if (Object.keys(errors).length > 0) {
    await ack({ response_action: 'errors', errors });
    return;
  }

  await ack();

  const poll = createPoll({
    channelId: body.private_metadata,
    userId: body.user.id,
    title,
    description,
    mode,
    maxSelections,
    options: parsed.options,
  });

  await client.chat.postMessage({
    channel: poll.channelId,
    text: `🗳️ Neue Abstimmung: ${poll.title}`,
    blocks: buildPollMessage(poll),
  });
});

app.action('vote', async ({ ack, body, action, client }) => {
  await ack();
  const [pollId, optionIndexRaw] = action.value.split('|');
  const poll = polls.get(pollId);
  if (!poll) return;
  const result = recordVote(poll, body.user.id, Number(optionIndexRaw));
  if (result.error) {
    await client.chat.postEphemeral({
      channel: body.channel.id,
      user: body.user.id,
      text: `⚠️ ${result.error}`,
    });
    return;
  }
  await client.chat.postEphemeral({
    channel: body.channel.id,
    user: body.user.id,
    text: result.changed === false
      ? '✅ Stimme wurde geändert.'
      : '✅ Stimme abgegeben. Du kannst jederzeit wieder abstimmen.',
  });
});

app.action('results', async ({ ack, body, action, client }) => {
  await ack();
  const poll = polls.get(action.value);
  if (!poll) return;
  await client.chat.postEphemeral({
    channel: body.channel.id,
    user: body.user.id,
    text: buildResultsText(poll),
  });
});

(async () => {
  await app.start();
  console.log('⚡️ TeamStimme läuft');
})();
