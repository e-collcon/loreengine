import { readFile, writeFile } from 'node:fs/promises';

const seedPattern = /(<script type="application\/json" id="seed">)([\s\S]*?)(<\/script>)/g;
const roles = new Set(['E', 'Lexie', 'Jenny', 'Emily', 'Gigi']);
const statuses = new Set(['todo', 'progress', 'review', 'blocked', 'done', 'deferred']);
const priorities = new Set(['High', 'Normal', 'Low']);
const editable = new Set([
  'title', 'phase', 'group', 'week', 'status', 'priority', 'owner', 'accept',
  'req', 'build', 'e', 'refs', 'deps', 'action', 'actionDone', 'rank',
]);
const text = (value) => typeof value === 'string' && !!value.trim();
const date = (value) => typeof value === 'string' && (
  value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)))
);
const isHttps = (value) => URL.canParse(value) && new URL(value).protocol === 'https:';

function validateCard(card, groups) {
  const { id, group, status, priority, week, refs, deps, action, actionDone, rank } = card;
  const required = ['title', 'phase', 'build', 'accept', 'initial', 'req', 'e'];
  const validOwner = typeof card.owner === 'string';
  const validAction = action === null || (
    Array.isArray(action) && action.length === 3 &&
    ['now', 'later'].includes(action[0]) && text(action[1]) && text(action[2])
  );
  const validEvidence = Array.isArray(refs) && refs.every((ref) => (
    Array.isArray(ref) && ref.length === 2 && text(ref[0]) && text(ref[1]) && isHttps(ref[1])
  ));
  if (!required.every((key) => text(card[key])) || !validOwner || !groups.has(group) ||
      !statuses.has(status) || !priorities.has(priority) || !date(week) || !validEvidence ||
      !Array.isArray(deps) || !deps.every(text) || new Set(deps).size !== deps.length ||
      !validAction || typeof actionDone !== 'boolean' || !Number.isFinite(rank) || rank < 0) {
    throw new Error(`Invalid card fields on ${id}.`);
  }
}

function validateDependencies(cardsById) {
  const visiting = new Set();
  const finished = new Set();
  function visit(id) {
    if (visiting.has(id)) throw new Error(`Dependency cycle includes ${id}.`);
    if (finished.has(id)) return;
    const card = cardsById.get(id);
    if (!card) throw new Error(`Unknown prerequisite ${id}.`);
    visiting.add(id);
    for (const dependency of card.deps) visit(dependency);
    visiting.delete(id);
    finished.add(id);
  }
  for (const id of cardsById.keys()) visit(id);
}

function applyChanges(seed, changeSet, now) {
  const { baseRevision, actor, changes } = changeSet;
  if (!Number.isSafeInteger(seed.revision) || baseRevision !== seed.revision) {
    throw new Error(`Board revision is ${seed.revision}. Read the current board before applying changes.`);
  }
  if (!roles.has(actor) || !Array.isArray(changes) || changes.length === 0) {
    throw new Error('Specify a project role and at least one card change.');
  }

  const groups = new Set(seed.groups.map(({ id }) => id));
  const cards = seed.items.map((card, index) => ({
    rank: index + 1, actionDone: false, notes: [], ...card,
  }));
  const byId = new Map(cards.map((card) => [card.id, card]));
  if (byId.size !== cards.length) throw new Error('The board contains duplicate task IDs.');
  let taskNumber = Math.max(0, ...cards.map(({ id }) => /^LE-\d+$/.test(id) ? Number(id.slice(3)) : 0));
  let lastRank = Math.max(0, ...cards.map(({ rank }) => rank));
  const activity = [];
  const touched = new Set();

  for (const { id, create, summary, fields, note } of changes) {
    if (!text(summary) || !fields || Array.isArray(fields) || typeof fields !== 'object' ||
        Object.keys(fields).some((key) => !editable.has(key))) {
      throw new Error('Each change needs a summary and valid editable fields.');
    }
    if (note !== undefined && !text(note)) throw new Error('A note must contain text.');
    if (create && id) throw new Error('Omit the ID when creating a card.');
    let card = byId.get(id);
    if (create) {
      const newId = `LE-${String(++taskNumber).padStart(3, '0')}`;
      card = {
        id: newId, rank: ++lastRank, status: 'todo', priority: 'Normal', week: '',
        owner: '', req: '—', e: '—', refs: [], deps: [], notes: [], action: null, actionDone: false,
      };
    }
    if (!card) throw new Error(`Card ${id} does not exist.`);
    if (touched.has(card.id)) throw new Error(`Combine the changes for ${card.id} into one entry.`);
    touched.add(card.id);
    if (create || Object.hasOwn(fields, 'status')) card.initial = summary.trim();
    Object.assign(card, fields);
    if (create && !text(card.owner)) throw new Error(`Assign an owner to ${card.id}.`);
    if (note) card.notes.push({ time: now, text: `${actor} · ${note.trim()}` });
    validateCard(card, groups);
    byId.set(card.id, card);
    activity.push({ id: card.id, text: `${actor} · ${summary.trim()}`, time: now });
  }

  validateDependencies(byId);
  return {
    ...seed,
    revision: seed.revision + 1,
    items: [...byId.values()],
    activity: [...activity.reverse(), ...(seed.activity ?? [])].slice(0, 200),
  };
}

try {
  const [boardPath, changePath, outputPath] = process.argv.slice(2);
  if (!boardPath || !changePath || !outputPath || process.argv.length !== 5) {
    throw new Error('Usage: node tools/update-project-board.mjs <board.html> <change.json> <new-board.html>');
  }
  const [html, input] = await Promise.all([readFile(boardPath, 'utf8'), readFile(changePath, 'utf8')]);
  const matches = [...html.matchAll(seedPattern)];
  if (matches.length !== 1) throw new Error('Expected one LoreEngine board record in the HTML.');
  const updated = applyChanges(JSON.parse(matches[0][2]), JSON.parse(input), new Date().toISOString());
  const payload = JSON.stringify(updated).replaceAll('<', '\\u003c');
  const candidate = html.replace(seedPattern, (_, open, _old, close) => open + payload + close);
  await writeFile(outputPath, candidate, { encoding: 'utf8', flag: 'wx' });
  console.log(`Prepared board revision ${updated.revision}. Changed cards: ${updated.activity.slice(0, JSON.parse(input).changes.length).map(({ id }) => id).join(', ')}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
