// Turns the CSV files exported from the original Base44 app into this app's backup format.
import { parseBackup } from './db.js';

const SCHEMAS = {
  Player: { text: ['name', 'phone', 'status'], number: [] },
  Game: { text: ['date', 'location', 'start_time', 'end_time', 'status'], number: ['base_buyin'] },
  BuyIn: {
    text: ['game_id', 'player_id', 'payment_method', 'timestamp'],
    number: ['amount', 'rebuy_number'],
  },
  GameResult: { text: ['game_id', 'player_id'], number: ['cashout_amount', 'total_buyin', 'net_profit'] },
};
const TABLE_NAMES = { Player: 'שחקנים', Game: 'משחקים', BuyIn: 'קניות', GameResult: 'תוצאות' };

export class ImportError extends Error {}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else if (char !== '\r') cell += char;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [header = [], ...body] = rows.filter((cells) => cells.some((value) => value !== ''));
  return {
    columns: header.map((name) => name.trim()),
    rows: body.map((cells) => Object.fromEntries(header.map((name, i) => [name.trim(), cells[i] ?? '']))),
  };
}

function tableFor(columns) {
  const has = (name) => columns.includes(name);
  if (has('cashout_amount')) return 'GameResult';
  if (has('amount') && has('player_id')) return 'BuyIn';
  if (has('base_buyin')) return 'Game';
  if (has('name')) return 'Player';
  return null;
}

function convertRow(table, source) {
  const row = { id: source.id };
  for (const field of SCHEMAS[table].text) if (source[field]) row[field] = source[field];
  for (const field of SCHEMAS[table].number) {
    if (source[field] === undefined || source[field] === '') continue;
    const value = Number(source[field]);
    if (!Number.isFinite(value))
      throw new ImportError(`ערך לא תקין בטבלת ${TABLE_NAMES[table]}: ${source[field]}`);
    row[field] = value;
  }
  if (table === 'Game' && row.date) row.date = row.date.slice(0, 10);
  const now = new Date().toISOString();
  row.created_date = source.created_date || now;
  row.updated_date = source.updated_date || row.created_date;
  return row;
}

export function convertBase44Files(texts) {
  const data = {};
  for (const text of texts) {
    const { columns, rows } = parseCsv(text);
    const table = tableFor(columns);
    if (!table) throw new ImportError('אחד הקבצים אינו טבלה מוכרת של Poker Vegas PT.');
    if (data[table]) throw new ImportError(`טבלת ${TABLE_NAMES[table]} נבחרה פעמיים.`);
    if (!columns.includes('id')) throw new ImportError(`בטבלת ${TABLE_NAMES[table]} חסרה עמודת id.`);
    data[table] = rows.map((row) => convertRow(table, row));
  }
  const missing = Object.keys(SCHEMAS).filter((table) => !data[table]);
  if (missing.length) {
    throw new ImportError(
      `חסרים קבצים: ${missing.map((table) => TABLE_NAMES[table]).join(', ')}. בחר את כל הארבעה יחד.`,
    );
  }
  // Older rows first, the order this app stores them in.
  for (const rows of Object.values(data)) rows.sort((a, b) => a.created_date.localeCompare(b.created_date));
  return parseBackup(
    JSON.stringify({ app: 'poker-vegas-pt', version: 1, exported_at: new Date().toISOString(), data }),
  );
}
