import { formatShekels, formatSigned } from '@/lib/money';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/db';
import {
  Activity,
  ChartColumn,
  Flame,
  Shield,
  ShoppingCart,
  TrendingDown,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react';
import PlayerAvatar from '@/components/PlayerAvatar';
import { format } from 'date-fns';
import ComebackTable from '@/components/leaderboards/ComebackTable';

function SectionTitle({ icon: Icon, title, color = 'text-primary' }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <Icon className={`h-5 w-5 ${color}`} />
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
    </div>
  );
}

function RankBadge({ rank }) {
  return <span className="w-5 text-center font-semibold tabular-nums text-muted-foreground">{rank}</span>;
}

export default function Leaderboards() {
  const { data: games = [] } = useQuery({
    queryKey: ['games'],
    queryFn: () => db.entities.Game.list('-date'),
  });
  const { data: players = [] } = useQuery({
    queryKey: ['players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const { data: results = [] } = useQuery({
    queryKey: ['results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [] } = useQuery({
    queryKey: ['buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const finishedGames = useMemo(
    () =>
      games.filter((game) => game.status === 'finished').sort((w, _) => new Date(_.date) - new Date(w.date)),
    [games],
  );
  const playerName = (w) => {
    return players.find((player) => player.id === w)?.name || '?';
  };
  const lastFiveIds = useMemo(() => finishedGames.slice(0, 5).map((game) => game.id), [finishedGames]);
  const hotPlayers = useMemo(() => {
    const w = results.filter((result) => lastFiveIds.includes(result.game_id));
    const _ = {};
    w.forEach((P) => {
      _[P.player_id] ||
        (_[P.player_id] = {
          playerId: P.player_id,
          profit: 0,
          games: 0,
        });
      _[P.player_id].profit += P.net_profit || 0;
      _[P.player_id].games += 1;
    });
    return Object.values(_)
      .sort((P, A) => A.profit - P.profit)
      .slice(0, 5);
  }, [results, lastFiveIds]);
  const topBuyers = useMemo(() => {
    const w = buyIns.filter((buyIn) => lastFiveIds.includes(buyIn.game_id));
    const _ = {};
    w.forEach((P) => {
      _[P.player_id] ||
        (_[P.player_id] = {
          playerId: P.player_id,
          total: 0,
          count: 0,
        });
      _[P.player_id].total += P.amount || 0;
      _[P.player_id].count += 1;
    });
    return Object.values(_)
      .sort((P, A) => A.total - P.total)
      .slice(0, 5);
  }, [buyIns, lastFiveIds]);
  const biggestPots = useMemo(
    () =>
      finishedGames
        .map((game) => {
          const _ = buyIns
            .filter((buyIn) => buyIn.game_id === game.id)
            .reduce((sum, buyIn) => sum + (buyIn.amount || 0), 0);
          return {
            game,
            pool: _,
          };
        })
        .sort((w, _) => _.pool - w.pool)
        .slice(0, 3),
    [finishedGames, buyIns],
  );
  const biggestWins = useMemo(
    () => [...results].sort((w, _) => _.net_profit - w.net_profit).slice(0, 3),
    [results],
  );
  const biggestLosses = useMemo(
    () => [...results].sort((w, _) => w.net_profit - _.net_profit).slice(0, 3),
    [results],
  );
  const oneBuyInWins = useMemo(
    () =>
      results
        .filter(
          (result) =>
            buyIns.filter((buyIn) => buyIn.game_id === result.game_id && buyIn.player_id === result.player_id)
              .length === 1 && result.net_profit > 0,
        )
        .sort((w, _) => _.net_profit - w.net_profit)
        .slice(0, 3),
    [results, buyIns],
  );
  const tableBankers = useMemo(() => {
    const w = {};
    results.forEach((result) => {
      w[result.player_id] ||
        (w[result.player_id] = {
          playerId: result.player_id,
          total: 0,
        });
      w[result.player_id].total += result.net_profit || 0;
    });
    return Object.values(w)
      .filter((_) => _.total < 0)
      .sort((_, P) => _.total - P.total)
      .slice(0, 5);
  }, [results]);
  const rollercoaster = useMemo(() => {
    const w = {};
    results.forEach((result) => {
      w[result.player_id] ||
        (w[result.player_id] = {
          playerId: result.player_id,
          max: -1 / 0,
          min: 1 / 0,
        });
      w[result.player_id].max = Math.max(w[result.player_id].max, result.net_profit);
      w[result.player_id].min = Math.min(w[result.player_id].min, result.net_profit);
    });
    return Object.values(w)
      .filter((_) => _.max !== -1 / 0 && _.min !== 1 / 0 && _.max !== _.min)
      .map((_) => ({
        ..._,
        swing: _.max - _.min,
      }))
      .sort((_, P) => P.swing - _.swing)
      .slice(0, 5);
  }, [results]);
  const averages = useMemo(() => {
    if (finishedGames.length === 0) return null;
    const w = finishedGames.map((game) => {
      const N = buyIns
        .filter((buyIn) => buyIn.game_id === game.id)
        .reduce((sum, buyIn) => sum + (buyIn.amount || 0), 0);
      const k = [
        ...new Set(buyIns.filter((buyIn) => buyIn.game_id === game.id).map((buyIn) => buyIn.player_id)),
      ].length;
      return {
        pool: N,
        playerCount: k,
      };
    });
    const _ = w.reduce((sum, N) => sum + N.pool, 0);
    const P = w.reduce((sum, N) => sum + N.playerCount, 0);
    const A = _ / finishedGames.length;
    const O = P > 0 ? _ / P : 0;
    return {
      avgPot: A,
      avgPerPlayer: O,
      games: finishedGames.length,
    };
  }, [finishedGames, buyIns]);
  const winStreaks = useMemo(() => {
    const w = [...finishedGames].sort((P, A) => new Date(P.date) - new Date(A.date));
    const _ = {};
    players.forEach((player) => {
      _[player.id] = {
        current: 0,
        max: 0,
      };
    });
    w.forEach((P) => {
      results
        .filter((result) => result.game_id === P.id)
        .forEach((result) => {
          _[result.player_id] ||
            (_[result.player_id] = {
              current: 0,
              max: 0,
            });
          result.net_profit > 0
            ? ((_[result.player_id].current += 1),
              (_[result.player_id].max = Math.max(_[result.player_id].max, _[result.player_id].current)))
            : (_[result.player_id].current = 0);
        });
    });
    return Object.entries(_)
      .filter(([, P]) => P.max > 0)
      .map(([P, A]) => ({
        playerId: P,
        max: A.max,
        current: A.current,
      }))
      .sort((P, A) => A.max - P.max)
      .slice(0, 5);
  }, [finishedGames, results, players]);
  return (
    <div className="space-y-8" dir="rtl">
      <div>
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">טבלאות ושיאים</h1>
        <p className="text-muted-foreground text-sm mt-1">נתוני כל הזמנים של הקבוצה</p>
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={Flame} title="השחקן הלוהט (5 משחקים אחרונים)" color="text-orange-400" />
        {hotPlayers.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {hotPlayers.map((row, index) => (
              <div key={row.playerId} className="flex items-center gap-3 py-3">
                <RankBadge rank={index + 1} />
                <PlayerAvatar name={playerName(row.playerId)} size="sm" />
                <span className="flex-1 text-sm font-medium">{playerName(row.playerId)}</span>
                <span className="text-xs text-muted-foreground">
                  {row.games}
                  {' משחקים'}
                </span>
                <span
                  className={`text-sm font-bold ${row.profit >= 0 ? 'text-primary' : 'text-destructive'}`}
                >
                  {formatSigned(row.profit)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={ShoppingCart} title="הקונה המתמיד (5 משחקים אחרונים)" color="text-accent" />
        {topBuyers.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {topBuyers.map((row, index) => (
              <div key={row.playerId} className="flex items-center gap-3 py-3">
                <RankBadge rank={index + 1} />
                <PlayerAvatar name={playerName(row.playerId)} size="sm" />
                <span className="flex-1 text-sm font-medium">{playerName(row.playerId)}</span>
                <span className="text-xs text-muted-foreground">
                  {row.count}
                  {' קניות'}
                </span>
                <span className="text-sm font-bold text-foreground">{formatShekels(row.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={Wallet} title="הקופות הגדולות ביותר" />
        {biggestPots.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {biggestPots.map(({ game, pool }, index) => (
              <div key={game.id} className="flex items-center gap-3 py-3">
                <RankBadge rank={index + 1} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{game.location || 'ערב פוקר'}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(game.date), 'dd/MM/yyyy')}</p>
                </div>
                <span className="text-sm font-bold text-primary">{formatShekels(pool)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={Trophy} title="הזכיות הגדולות ביותר" color="text-primary" />
        {biggestWins.filter((result) => result.net_profit > 0).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {biggestWins
              .filter((result) => result.net_profit > 0)
              .map((result, index) => {
                const P = games.find((game) => game.id === result.game_id);
                return (
                  <div key={result.id || index} className="flex items-center gap-3 py-3">
                    <RankBadge rank={index + 1} />
                    <PlayerAvatar name={playerName(result.player_id)} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{playerName(result.player_id)}</p>
                      <p className="text-xs text-muted-foreground">
                        {P ? format(new Date(P.date), 'dd/MM/yyyy') : ''}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-primary">{formatSigned(result.net_profit)}</span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={TrendingDown} title="ההפסדים הגדולים ביותר" color="text-destructive" />
        {biggestLosses.filter((result) => result.net_profit < 0).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {biggestLosses
              .filter((result) => result.net_profit < 0)
              .map((result, index) => {
                const P = games.find((game) => game.id === result.game_id);
                return (
                  <div key={result.id || index} className="flex items-center gap-3 py-3">
                    <RankBadge rank={index + 1} />
                    <PlayerAvatar name={playerName(result.player_id)} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{playerName(result.player_id)}</p>
                      <p className="text-xs text-muted-foreground">
                        {P ? format(new Date(P.date), 'dd/MM/yyyy') : ''}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-destructive">
                      {formatShekels(result.net_profit)}
                    </span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
      <ComebackTable games={games} players={players} results={results} buyins={buyIns} />
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={Shield} title="מדד היציבות — ניצחון ללא רי-ביי" color="text-primary" />
        {oneBuyInWins.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {oneBuyInWins.map((result, index) => {
              const P = games.find((game) => game.id === result.game_id);
              return (
                <div key={result.id || index} className="flex items-center gap-3 py-3">
                  <RankBadge rank={index + 1} />
                  <PlayerAvatar name={playerName(result.player_id)} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{playerName(result.player_id)}</p>
                    <p className="text-xs text-muted-foreground">
                      {P ? format(new Date(P.date), 'dd/MM/yyyy') : ''}
                      {' • קנייה אחת בלבד'}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-primary">{formatSigned(result.net_profit)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={TrendingDown} title="הבנקאי של השולחן — הפסדן הכולל" color="text-destructive" />
        {tableBankers.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {tableBankers.map((row, index) => (
              <div key={row.playerId} className="flex items-center gap-3 py-3">
                <RankBadge rank={index + 1} />
                <PlayerAvatar name={playerName(row.playerId)} size="sm" />
                <span className="flex-1 text-sm font-medium">{playerName(row.playerId)}</span>
                <span className="text-sm font-bold text-destructive">{formatShekels(row.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={Activity} title="מדד התנודתיות — הרולרקואסטר" color="text-violet-600" />
        {rollercoaster.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {rollercoaster.map((row, index) => (
              <div key={row.playerId} className="flex items-center gap-3 py-3">
                <RankBadge rank={index + 1} />
                <PlayerAvatar name={playerName(row.playerId)} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{playerName(row.playerId)}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-primary">{formatSigned(row.max)}</span>
                    {' / '}
                    <span className="text-destructive">{formatShekels(row.min)}</span>
                  </p>
                </div>
                <span className="text-sm font-bold text-violet-600">±{formatShekels(row.swing)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <SectionTitle icon={ChartColumn} title="ממוצע קופה לשחקן במועדון" color="text-sky-700" />
        {averages ? (
          <div className="grid grid-cols-3 gap-3 mt-1">
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">ממוצע קופה</p>
              <p className="text-lg font-bold text-sky-700">
                ₪{Math.round(averages.avgPot).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">לערב</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">ממוצע לשחקן</p>
              <p className="text-lg font-bold text-foreground">
                ₪{Math.round(averages.avgPerPlayer).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">לערב</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">ערבים</p>
              <p className="text-lg font-bold text-foreground">{averages.games}</p>
              <p className="text-xs text-muted-foreground">מוקלטים</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        )}
      </div>
      <div className="panel rounded-3xl p-4 pb-6">
        <SectionTitle icon={Zap} title="רצף הניצחונות הארוך ביותר" color="text-accent" />
        {winStreaks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {winStreaks.map((row, index) => (
              <div key={row.playerId} className="flex items-center gap-3 py-3">
                <RankBadge rank={index + 1} />
                <PlayerAvatar name={playerName(row.playerId)} size="sm" />
                <span className="flex-1 text-sm font-medium">{playerName(row.playerId)}</span>
                <div className="text-left">
                  <span className="text-sm font-bold text-accent">
                    {row.max}
                    {' ניצחונות ברצף'}
                  </span>
                  {row.current > 0 && <p className="text-xs text-primary">🔥 פעיל כעת ({row.current})</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
