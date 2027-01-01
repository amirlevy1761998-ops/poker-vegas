import { formatSigned } from '@/lib/money';
import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/db';
import PullToRefresh from '@/components/PullToRefresh';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PlayerAvatar from '@/components/PlayerAvatar';

export default function Analytics() {
  const { data: players = [], refetch: refetchPlayers } = useQuery({
    queryKey: ['players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const { data: results = [], refetch: refetchResults } = useQuery({
    queryKey: ['analytics', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [], refetch: refetchBuyIns } = useQuery({
    queryKey: ['analytics', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const { data: games = [], refetch: refetchGames } = useQuery({
    queryKey: ['analytics', 'games'],
    queryFn: () => db.entities.Game.list('-date'),
  });
  const refreshAll = useCallback(async () => {
    await Promise.all([refetchPlayers(), refetchResults(), refetchBuyIns(), refetchGames()]);
  }, [refetchPlayers, refetchResults, refetchBuyIns, refetchGames]);
  const buyInsByPlayerGame = useMemo(() => {
    const g = {};
    buyIns.forEach((buyIn) => {
      g[buyIn.player_id] || (g[buyIn.player_id] = {});
      g[buyIn.player_id][buyIn.game_id] = (g[buyIn.player_id][buyIn.game_id] || 0) + (buyIn.amount || 0);
    });
    return g;
  }, [buyIns]);
  const stats = useMemo(() => {
    const g = {};
    results.forEach((result) => {
      g[result.player_id] ||
        (g[result.player_id] = {
          profit: 0,
          games: 0,
          wins: 0,
        });
      const v =
        (buyInsByPlayerGame[result.player_id] && buyInsByPlayerGame[result.player_id][result.game_id]) ||
        result.total_buyin ||
        0;
      const b = Math.round(((result.cashout_amount || 0) - v) * 100) / 100;
      g[result.player_id].profit += b;
      g[result.player_id].games += 1;
      b > 0 && (g[result.player_id].wins += 1);
    });
    return players
      .filter((player) => g[player.id])
      .map((player) => ({
        player,
        ...g[player.id],
        profit: Math.round(g[player.id].profit * 100) / 100,
        winRate: g[player.id].games > 0 ? Math.round((g[player.id].wins / g[player.id].games) * 100) : 0,
        avg: g[player.id].games > 0 ? Math.round(g[player.id].profit / g[player.id].games) : 0,
      }))
      .sort((S, v) => v.profit - S.profit);
  }, [players, results, buyInsByPlayerGame]);
  const chartData = stats.slice(0, 8).map((stat) => ({
    name: stat.player.name.split(' ')[0],
    profit: stat.profit,
  }));
  const finishedGames = games.filter((game) => game.status === 'finished');
  return (
    <PullToRefresh onRefresh={refreshAll}>
      <div className="space-y-6" dir="rtl">
        <div>
          <h1 className="text-[34px] font-bold leading-tight tracking-tight">סטטיסטיקות</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {finishedGames.length}
            {' ערבים • '}
            {players.length}
            {' שחקנים'}
          </p>
        </div>
        {chartData.length > 0 && (
          <div className="panel rounded-3xl p-4">
            <h2 className="font-semibold text-sm mb-4">מאזן שחקנים (₪)</h2>
            <div dir="ltr">
              <ResponsiveContainer width="100%" height={230}>
                <BarChart
                  data={chartData}
                  margin={{
                    top: 0,
                    right: 0,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <XAxis
                    axisLine={false}
                    tickLine={false}
                    dataKey="name"
                    tick={{
                      fontSize: 12,
                      fill: 'hsl(var(--muted-foreground))',
                    }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={62}
                    tickFormatter={(value) =>
                      `${value < 0 ? '-' : ''}₪${Math.abs(value).toLocaleString('en-US')}`
                    }
                    tick={{
                      fontSize: 12,
                      fill: 'hsl(var(--muted-foreground))',
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--foreground) / 0.05)' }}
                    contentStyle={{
                      direction: 'rtl',
                      borderRadius: 10,
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                    }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(g) => [`₪${g}`, 'מאזן']}
                  />
                  <Bar isAnimationActive={false} dataKey="profit" radius={10} maxBarSize={30}>
                    {chartData.map((point, index) => (
                      <Cell
                        key={index}
                        fill={point.profit >= 0 ? 'hsl(var(--primary))' : 'hsl(var(--destructive))'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        <div className="panel rounded-3xl overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/30">
            <div className="grid grid-cols-12 text-xs text-muted-foreground font-medium">
              <span className="col-span-4">שחקן</span>
              <span className="col-span-2 text-center">משחקים</span>
              <span className="col-span-3 text-center">אחוז נצחון</span>
              <span className="col-span-3 text-center">ממוצע</span>
            </div>
          </div>
          <div className="divide-y divide-border">
            {stats.length === 0 ? (
              <div className="p-10 text-center text-muted-foreground text-sm">אין נתונים עדיין</div>
            ) : (
              stats.map((stat) => (
                <div key={stat.player.id} className="grid grid-cols-12 items-center p-3">
                  <div className="col-span-4 flex items-center gap-2">
                    <PlayerAvatar name={stat.player.name} size="sm" />
                    <span className="text-sm font-medium truncate">{stat.player.name.split(' ')[0]}</span>
                  </div>
                  <span className="col-span-2 text-center text-sm text-muted-foreground">{stat.games}</span>
                  <span className="col-span-3 text-center text-sm font-medium">{stat.winRate}%</span>
                  <span
                    className={`col-span-3 text-center text-sm font-bold ${stat.avg >= 0 ? 'text-primary' : 'text-destructive'}`}
                  >
                    {formatSigned(stat.avg)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </PullToRefresh>
  );
}
