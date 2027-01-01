import { describe, expect, it } from 'vitest';
import { convertBase44Files, parseCsv } from '../src/lib/base44Import.js';
import { calculateTransfers } from '../src/lib/settlement.js';

const files = {
  players:
    'id,name,phone,created_date\np1,"כהן, ""דני""",050-1,2025-01-01T00:00:00\np2,רון,,2025-01-02T00:00:00\n',
  games: 'id,date,location,base_buyin,status\ng1,2025-02-01,"בית\nשל אמיר",100,finished\n',
  buyIns: 'id,game_id,player_id,amount\nb1,g1,p1,100\nb2,g1,p2,200\n',
  results:
    '\uFEFFid,game_id,player_id,cashout_amount,total_buyin,net_profit\r\nr1,g1,p1,300,100,200\r\nr2,g1,p2,0,200,-200\r\n',
};

describe('Base44 import', () => {
  it('reads quotes, commas and line breaks inside cells', () => {
    expect(parseCsv(files.players).rows[0].name).toBe('כהן, "דני"');
    expect(parseCsv(files.games).rows[0].location).toBe('בית\nשל אמיר');
  });
  it('recognises the four tables in any order and keeps ids and amounts', () => {
    const { data } = convertBase44Files([files.results, files.players, files.buyIns, files.games]);
    expect(data.Player.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(data.GameResult[1]).toMatchObject({ game_id: 'g1', cashout_amount: 0, net_profit: -200 });
  });
  it('refuses a partial set or a bad number', () => {
    expect(() => convertBase44Files([files.players])).toThrow('חסרים קבצים');
    expect(() => convertBase44Files([files.buyIns.replace('200', 'abc')])).toThrow('לא תקין');
  });
});

describe('settlement', () => {
  it('moves exactly what the losers owe to the winners', () => {
    const net = { a: 300, b: -100, c: -200 };
    const results = Object.entries(net).map(([player_id, net_profit]) => ({ player_id, net_profit }));
    expect(calculateTransfers(results)).toEqual([
      { from: 'c', to: 'a', amount: 200 },
      { from: 'b', to: 'a', amount: 100 },
    ]);
  });
});
