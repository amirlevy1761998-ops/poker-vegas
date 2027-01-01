// The data store the screens use. Rows live on this device, or in the shared club once one is open.
import { Preferences } from '@capacitor/preferences';
import { cloudTables, getClub } from '@/lib/cloud';

const COLLECTIONS = ['Player', 'Game', 'BuyIn', 'GameResult'];
const storageKey = (name) => `poker_data_${name}`;
const cache = {};
const shared = () => !!getClub().code;
let writeQueue = Promise.resolve();

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Cache the promise, not the value, so parallel first reads share one load.
function load(name) {
  return shared() ? cloudTables.load(name) : loadLocal(name);
}

function loadLocal(name) {
  if (!cache[name]) {
    cache[name] = Preferences.get({ key: storageKey(name) }).then(({ value }) =>
      value ? JSON.parse(value) : [],
    );
    cache[name].catch(() => delete cache[name]);
  }
  return cache[name];
}

// Writes run one at a time; memory changes only after the device confirmed the save.
function enqueue(task) {
  const run = writeQueue.then(task);
  writeQueue = run.catch(() => {});
  return run;
}

async function save(name, rows) {
  await Preferences.set({ key: storageKey(name), value: JSON.stringify(rows) });
  cache[name] = Promise.resolve(rows);
}

function compare(a, b) {
  if (a === b) return 0;
  if (a === undefined || a === null) return -1;
  if (b === undefined || b === null) return 1;
  return a < b ? -1 : 1;
}

function collection(name) {
  const bulkCreate = (items) =>
    enqueue(async () => {
      const now = new Date().toISOString();
      const created = items.map((item) => ({ ...item, id: newId(), created_date: now, updated_date: now }));
      if (shared()) await cloudTables.create(name, created);
      else await save(name, [...(await load(name)), ...created]);
      return created;
    });

  return {
    bulkCreate,
    create: async (item) => (await bulkCreate([item]))[0],
    update: (id, changes) =>
      enqueue(async () => {
        const rows = await load(name);
        if (!rows.some((row) => row.id === id)) throw new Error(`${name} ${id} not found`);
        if (shared()) {
          const stamped = { ...changes, updated_date: new Date().toISOString() };
          await cloudTables.update(name, id, stamped);
          return { ...rows.find((row) => row.id === id), ...stamped, id };
        }
        const next = rows.map((row) =>
          row.id === id ? { ...row, ...changes, id, updated_date: new Date().toISOString() } : row,
        );
        await save(name, next);
        return next.find((row) => row.id === id);
      }),
    delete: (id) =>
      enqueue(async () => {
        if (shared()) return cloudTables.delete(name, id);
        const rows = await load(name);
        await save(
          name,
          rows.filter((row) => row.id !== id),
        );
      }),
    // sort: "field" or "-field". Newest-added first breaks ties in descending order.
    list: async (sort, limit) => {
      let rows = [...(await load(name))];
      if (sort) {
        const descending = sort.startsWith('-');
        const field = descending ? sort.slice(1) : sort;
        if (descending) rows.reverse();
        rows.sort((a, b) => (descending ? compare(b[field], a[field]) : compare(a[field], b[field])));
      }
      return limit ? rows.slice(0, limit) : rows;
    },
    filter: async (query) =>
      (await load(name)).filter((row) =>
        Object.entries(query).every(([field, value]) => row[field] === value),
      ),
  };
}

export const db = {
  entities: Object.fromEntries(COLLECTIONS.map((name) => [name, collection(name)])),
};

export async function exportData() {
  const data = {};
  for (const name of COLLECTIONS) data[name] = await load(name);
  return { app: 'poker-vegas-pt', version: 1, exported_at: new Date().toISOString(), data };
}

const isText = (value) => typeof value === 'string' && value !== '';
const isOptionalNumber = (value) => value === undefined || value === null || Number.isFinite(value);
const rowChecks = {
  Player: (row) => isText(row.name),
  Game: (row) =>
    isText(row.date) && !Number.isNaN(new Date(row.date).getTime()) && isOptionalNumber(row.base_buyin),
  BuyIn: (row) => isText(row.game_id) && isText(row.player_id) && Number.isFinite(row.amount),
  GameResult: (row) =>
    isText(row.game_id) &&
    isText(row.player_id) &&
    Number.isFinite(row.cashout_amount) &&
    isOptionalNumber(row.total_buyin) &&
    Number.isFinite(row.net_profit),
};

export function parseBackup(text) {
  const backup = JSON.parse(text);
  const valid =
    backup?.app === 'poker-vegas-pt' &&
    backup.version === 1 &&
    COLLECTIONS.every(
      (name) =>
        Array.isArray(backup.data?.[name]) &&
        backup.data[name].every((row) => row && isText(row.id) && rowChecks[name](row)),
    );
  if (!valid) throw new Error('Invalid backup file');
  return backup;
}

// Replaces everything; puts the previous data back if any part fails to save.
export function importData(backup) {
  return enqueue(async () => {
    if (shared()) return cloudTables.replace(backup.data);
    const previous = {};
    for (const name of COLLECTIONS) previous[name] = await load(name);
    try {
      for (const name of COLLECTIONS) await save(name, backup.data[name]);
    } catch (error) {
      for (const name of COLLECTIONS) await save(name, previous[name]);
      throw error;
    }
  });
}

export async function readLocalData() {
  return Object.fromEntries(await Promise.all(COLLECTIONS.map(async (name) => [name, await loadLocal(name)])));
}

// Only ever touches this device, never the shared club.
export function clearData() {
  return enqueue(async () => {
    for (const name of COLLECTIONS) {
      await Preferences.remove({ key: storageKey(name) });
      cache[name] = Promise.resolve([]);
    }
  });
}
