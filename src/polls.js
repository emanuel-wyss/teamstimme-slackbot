const { polls } = require('./store');

const MAX_OPTIONS = 50;
const MAX_BUTTONS_PER_BLOCK = 25;

function parseOptions(raw) {
  const options = raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (options.length < 2) return { error: 'Mindestens 2 Antwortmöglichkeiten angeben (eine pro Zeile).' };
  if (options.length > MAX_OPTIONS) return { error: `Maximal ${MAX_OPTIONS} Antwortmöglichkeiten erlaubt.` };
  const unique = new Set(options.map((o) => o.toLowerCase()));
  if (unique.size !== options.length) return { error: 'Antwortmöglichkeiten müssen eindeutig sein.' };
  return { options };
}

function buildPollModal(channelId) {
  return {
    type: 'modal',
    callback_id: 'poll_modal',
    private_metadata: channelId,
    title: { type: 'plain_text', text: 'Neue Abstimmung' },
    submit: { type: 'plain_text', text: 'Erstellen' },
    close: { type: 'plain_text', text: 'Abbrechen' },
    blocks: [
      {
        type: 'input',
        block_id: 'title_block',
        label: { type: 'plain_text', text: 'Titel' },
        element: { type: 'plain_text_input', action_id: 'title', max_length: 150 },
      },
      {
        type: 'input',
        block_id: 'description_block',
        optional: true,
        label: { type: 'plain_text', text: 'Beschreibung' },
        element: { type: 'plain_text_input', action_id: 'description', multiline: true, max_length: 1000 },
      },
      {
        type: 'input',
        block_id: 'mode_block',
        label: { type: 'plain_text', text: 'Art der Abstimmung' },
        element: {
          type: 'static_select',
          action_id: 'mode',
          options: [
            { text: { type: 'plain_text', text: 'Nur eine Antwort möglich' }, value: 'single' },
            { text: { type: 'plain_text', text: 'Mehrfachauswahl möglich' }, value: 'multiple' },
            { text: { type: 'plain_text', text: 'Begrenzte Anzahl wählbar' }, value: 'limited' },
          ],
          initial_option: {
            text: { type: 'plain_text', text: 'Nur eine Antwort möglich' },
            value: 'single',
          },
        },
      },
      {
        type: 'input',
        block_id: 'max_block',
        optional: true,
        label: { type: 'plain_text', text: 'Maximale Anzahl Stimmen pro Person (bei begrenzter Auswahl)' },
        element: {
          type: 'plain_text_input',
          action_id: 'max_selections',
          placeholder: { type: 'plain_text', text: 'z. B. 3' },
        },
      },
      {
        type: 'input',
        block_id: 'options_block',
        label: { type: 'plain_text', text: `Antwortmöglichkeiten (eine pro Zeile, max. ${MAX_OPTIONS})` },
        element: { type: 'plain_text_input', action_id: 'options', multiline: true, max_length: 3000 },
      },
    ],
  };
}

function createPoll({ channelId, userId, title, description, mode, maxSelections, options }) {
  const poll = {
    id: `poll_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    channelId,
    creatorId: userId,
    title,
    description: description || '',
    mode,
    maxSelections: mode === 'limited' ? maxSelections : null,
    options,
    votes: new Map(),
    createdAt: new Date().toISOString(),
  };
  polls.set(poll.id, poll);
  return poll;
}

function buildPollMessage(poll) {
  const blocks = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `🗳️ ${poll.title}` },
    },
  ];
  if (poll.description) {
    blocks.push({ type: 'section', text: { type: 'mrkdwn', text: poll.description } });
  }
  const modeText =
    poll.mode === 'single'
      ? 'Nur *eine* Antwort möglich.'
      : poll.mode === 'multiple'
        ? 'Mehrfachauswahl möglich.'
        : `Max. *${poll.maxSelections}* Stimmen pro Person.`;
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: modeText }] });

  const chunks = [];
  for (let i = 0; i < poll.options.length; i += MAX_BUTTONS_PER_BLOCK) {
    chunks.push(poll.options.slice(i, i + MAX_BUTTONS_PER_BLOCK));
  }
  chunks.forEach((chunk, chunkIndex) => {
    blocks.push({
      type: 'actions',
      block_id: `vote_chunk_${chunkIndex}`,
      elements: chunk.map((option, localIndex) => {
        const globalIndex = chunkIndex * MAX_BUTTONS_PER_BLOCK + localIndex;
        return {
          type: 'button',
          action_id: 'vote',
          text: { type: 'plain_text', text: option, emoji: true },
          value: `${poll.id}|${globalIndex}`,
        };
      }),
    });
  });
  blocks.push({
    type: 'actions',
    elements: [
      {
        type: 'button',
        action_id: 'results',
        text: { type: 'plain_text', text: '📊 Ergebnisse anzeigen' },
        value: poll.id,
        style: 'primary',
      },
    ],
  });
  return blocks;
}

function recordVote(poll, userId, optionIndex) {
  if (optionIndex < 0 || optionIndex >= poll.options.length) return { error: 'Ungültige Option.' };
  const current = polls.get(poll.id).votes.get(userId) || new Set();
  if (poll.mode === 'single') {
    poll.votes.set(userId, new Set([optionIndex]));
    return { ok: true, changed: !(current.size === 1 && current.has(optionIndex)) };
  }
  if (current.has(optionIndex)) {
    current.delete(optionIndex);
  } else {
    if (poll.mode === 'limited' && current.size >= poll.maxSelections) {
      return { error: `Du hast bereits ${poll.maxSelections} Stimmen abgegeben.` };
    }
    current.add(optionIndex);
  }
  poll.votes.set(userId, current);
  return { ok: true };
}

function buildResultsText(poll) {
  const counts = poll.options.map(() => 0);
  for (const set of poll.votes.values()) {
    for (const idx of set) counts[idx] += 1;
  }
  const totalVotes = [...poll.votes.values()].reduce((sum, set) => sum + set.size, 0);
  const lines = poll.options.map((option, i) => {
    const bar = '█'.repeat(counts[i]);
    return `${counts[i]} ${bar} ${option}`;
  });
  return `*Ergebnisse: ${poll.title}*\n\n${lines.join('\n')}\n\n_Gesamt: ${totalVotes} Stimme(n) von ${poll.votes.size} Person(en)_`;
}

module.exports = {
  MAX_OPTIONS,
  parseOptions,
  buildPollModal,
  createPoll,
  buildPollMessage,
  recordVote,
  buildResultsText,
};
