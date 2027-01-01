import { formatShekels, formatSigned } from '@/lib/money';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/db';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

const guestPlayer = {
  id: '__guest__',
  name: 'שחקן אורח',
  status: 'active',
};

export default function Profits() {
  const { data: players = [] } = useQuery({
    queryKey: ['profits', 'players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const { data: results = [] } = useQuery({
    queryKey: ['profits', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [] } = useQuery({
    queryKey: ['profits', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const rows = useMemo(() => {
    const a = new Set(players.map((player) => player.id));
    const u = {};
    const f = (g) => (a.has(g) ? g : '__guest__');
    results.forEach((result) => {
      const S = f(result.player_id);
      u[S] ||
        (u[S] = {
          cashout: 0,
          buyin: 0,
          games: 0,
        });
      u[S].cashout += result.cashout_amount || 0;
      u[S].games += 1;
    });
    buyIns.forEach((buyIn) => {
      const S = f(buyIn.player_id);
      u[S] ||
        (u[S] = {
          cashout: 0,
          buyin: 0,
          games: 0,
        });
      u[S].buyin += buyIn.amount || 0;
    });
    const d = players.filter((player) => u[player.id]);
    const h = !!u.__guest__;
    return [
      ...d.map((g) => ({
        player: g,
        ...u[g.id],
      })),
      ...(h
        ? [
            {
              player: guestPlayer,
              ...u.__guest__,
            },
          ]
        : []),
    ]
      .map((g) => ({
        ...g,
        profit: Math.round((g.cashout - g.buyin) * 100) / 100,
      }))
      .sort((g, S) => S.profit - g.profit);
  }, [players, results, buyIns]);
  const totalProfits = rows.filter((row) => row.profit > 0).reduce((sum, row) => sum + row.profit, 0);
  const totalLosses = rows.filter((row) => row.profit < 0).reduce((sum, row) => sum + row.profit, 0);
  const balance = Math.round((totalProfits + totalLosses) * 100) / 100;
  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">רווחים / הפסדים</h1>
        <p className="text-muted-foreground text-sm mt-1">מאזן מצטבר של כל שחקן</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="panel rounded-3xl p-4">
          <p className="text-xs text-muted-foreground mb-1">סה"כ רווחים</p>
          <p className="text-2xl font-semibold tracking-tight text-primary">{formatSigned(totalProfits)}</p>
        </div>
        <div className="panel rounded-3xl p-4">
          <p className="text-xs text-muted-foreground mb-1">סה"כ הפסדים</p>
          <p className="text-2xl font-semibold tracking-tight text-destructive">
            {formatShekels(totalLosses)}
          </p>
        </div>
      </div>
      <div
        className={`rounded-2xl px-4 py-3 flex items-center gap-2 text-sm ${Math.abs(balance) < 1 ? 'bg-primary/5 text-primary' : 'bg-destructive/5 text-destructive'}`}
      >
        {Math.abs(balance) < 1 ? (
          <span className="font-bold">✓ המאזן מושלם — סכום כל הרווחים וההפסדים שווה ₪0</span>
        ) : (
          <span className="font-bold">
            {'⚠ פער כולל של '}
            {formatSigned(balance)}
            {' — יש נתונים חסרים'}
          </span>
        )}
      </div>
      <div className="panel rounded-3xl overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="grid grid-cols-12 text-xs text-muted-foreground font-medium">
            <span className="col-span-1">#</span>
            <span className="col-span-5">שחקן</span>
            <span className="col-span-2 text-center">משחקים</span>
            <span className="col-span-4 text-left">מאזן</span>
          </div>
        </div>
        <div className="divide-y divide-border">
          {rows.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground text-sm">
              אין נתונים עדיין. שחקו ערב ראשון!
            </div>
          ) : (
            rows.map((row, index) => (
              <Link
                key={row.player.id}
                to={`/player/${row.player.id}`}
                className="grid grid-cols-12 items-center p-4 hover:bg-muted/30 transition-all"
              >
                <span className={`col-span-1 text-sm font-bold text-muted-foreground`}>{index + 1}</span>
                <div className="col-span-5 flex items-center gap-2">
                  <PlayerAvatar name={row.player.name} size="sm" />
                  <span className="text-sm font-medium truncate">{row.player.name}</span>
                </div>
                <span className="col-span-2 text-center text-sm text-muted-foreground">{row.games}</span>
                <div className="col-span-4 text-left flex items-center gap-1.5">
                  {row.profit > 0 ? (
                    <TrendingUp className="w-4 h-4 text-primary shrink-0" />
                  ) : row.profit < 0 ? (
                    <TrendingDown className="w-4 h-4 text-destructive shrink-0" />
                  ) : (
                    <Minus className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                  <span
                    className={`text-sm font-bold ${row.profit > 0 ? 'text-primary' : row.profit < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
                  >
                    {formatSigned(row.profit)}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
