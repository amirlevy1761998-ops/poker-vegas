import { formatSigned } from './money.js';

const monthNames = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

function monthKey(date) {
  if (!date) return null;
  const parts = String(date).split('T')[0].split('-');
  return parts.length < 2 || !parts[0] || !parts[1] ? null : `${parts[0]}-${parts[1]}`;
}

export function monthLabel(key) {
  if (!key) return '';
  const [year, month] = key.split('-');
  return `${monthNames[Number(month) - 1] ?? month} ${year}`;
}

export const formatNet = (value) => formatSigned(Math.round(value || 0));

export function buildMonthly({ games = [], players = [], results = [], buyins: buyIns = [] }) {
  const playersById = {};
  players.forEach((player) => {
    playersById[player.id] = player;
  });
  const finishedGames = games.filter((game) => game.status === 'finished' && game.date);
  const buyInSums = {};
  buyIns.forEach((buyIn) => {
    const h = buyIn.player_id + '|' + buyIn.game_id;
    buyInSums[h] = (buyInSums[h] || 0) + (buyIn.amount || 0);
  });
  const gamesByMonth = {};
  finishedGames.forEach((game) => {
    const h = monthKey(game.date);
    h && (gamesByMonth[h] = gamesByMonth[h] || []).push(game);
  });
  const monthKeys = Object.keys(gamesByMonth).sort((d, h) => h.localeCompare(d));
  const byMonth = {};
  monthKeys.forEach((month) => {
    const h = gamesByMonth[month];
    const y = new Set(h.map((O) => O.id));
    const g = results.filter((result) => y.has(result.game_id));
    const S = new Set(g.map((O) => O.player_id + '|' + O.game_id));
    const v = {};
    const b = (O) => {
      v[O] ||
        (v[O] = {
          player_id: O,
          gameIds: new Set(),
          buyins: 0,
          net: 0,
        });
      return v[O];
    };
    g.forEach((O) => {
      const C = buyInSums[O.player_id + '|' + O.game_id] ?? (O.total_buyin || 0);
      const N = O.cashout_amount || 0;
      const k = b(O.player_id);
      k.gameIds.add(O.game_id);
      k.buyins += C;
      k.net += N - C;
    });
    buyIns.forEach((buyIn) => {
      if (!y.has(buyIn.game_id)) return;
      const C = buyIn.player_id + '|' + buyIn.game_id;
      if (S.has(C)) return;
      const N = b(buyIn.player_id);
      N.gameIds.add(buyIn.game_id);
      N.buyins += buyIn.amount || 0;
      N.net -= buyIn.amount || 0;
    });
    const w = Object.values(v)
      .map((O) => {
        const C = playersById[O.player_id];
        return {
          player_id: O.player_id,
          name: C ? C.name : 'שחקן לא ידוע',
          games: O.gameIds.size,
          buyins: Math.round(O.buyins),
          net: Math.round(O.net),
        };
      })
      .sort((O, C) => C.net - O.net);
    const _ = w.reduce((sum, C) => sum + C.buyins, 0);
    const P = w.reduce((sum, C) => sum + C.net, 0);
    const A = w[0];
    byMonth[month] = {
      key: month,
      label: monthLabel(month),
      gameCount: h.length,
      totalPot: _,
      totalNet: P,
      rows: w,
      playerOfMonth: A && A.net > 0 ? A : null,
    };
  });
  return {
    monthKeys,
    byMonth,
  };
}

export function monthlyChampions(byMonth, monthKeys) {
  const champions = {};
  monthKeys.forEach((month) => {
    const i = byMonth[month];
    const o = i && i.rows[0];
    o &&
      o.net > 0 &&
      (champions[o.player_id] ||
        (champions[o.player_id] = {
          player_id: o.player_id,
          name: o.name,
          titles: 0,
          months: [],
        }),
      (champions[o.player_id].titles += 1),
      champions[o.player_id].months.push(i.label));
  });
  return Object.values(champions).sort((r, i) => i.titles - r.titles || r.name.localeCompare(i.name, 'he'));
}
