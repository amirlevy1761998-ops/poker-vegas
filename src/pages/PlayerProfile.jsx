import { formatSigned } from '@/lib/money';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdmin } from '@/lib/AdminContext';
import { db } from '@/lib/db';
import { buildScouting } from '@/lib/scouting';
import { buildPlayerHistory, computeAwards } from '@/lib/trophies';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Button } from '@/components/ui/button';
import { Calendar, ChevronRight, Flame, Minus, Trash2, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import BankrollChart from '@/components/player/BankrollChart';
import ScoutingReport from '@/components/player/ScoutingReport';
import CabinetSummary from '@/components/player/CabinetSummary';
import PersonalTrophies from '@/components/player/PersonalTrophies';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function PlayerProfile() {
  const { id: playerId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin } = useAdmin();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deletePlayer = useMutation({
    mutationFn: async () => {
      if (!isAdmin) throw new Error('אין הרשאה למחוק שחקנים');
      const _ = results.filter((result) => result.player_id === playerId);
      await Promise.all(_.map((P) => db.entities.GameResult.delete(P.id)));
      await db.entities.Player.delete(playerId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['players'],
      });
      queryClient.invalidateQueries({
        queryKey: ['results'],
      });
      navigate('/players');
    },
  });
  const { data: players = [] } = useQuery({
    queryKey: ['players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const { data: results = [] } = useQuery({
    queryKey: ['profile', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [] } = useQuery({
    queryKey: ['profile', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const { data: games = [] } = useQuery({
    queryKey: ['profile', 'games'],
    queryFn: () => db.entities.Game.list('-date'),
  });
  const player = players.find((player2) => player2.id === playerId);
  const playerResults = results.filter((result) => result.player_id === playerId);
  const buyInsByGame = useMemo(() => {
    const _ = {};
    buyIns
      .filter((buyIn) => buyIn.player_id === playerId)
      .forEach((buyIn) => {
        _[buyIn.game_id] = (_[buyIn.game_id] || 0) + (buyIn.amount || 0);
      });
    return _;
  }, [buyIns, playerId]);
  const gameHistory = useMemo(
    () =>
      playerResults
        .map((result) => {
          const P = games.find((game) => game.id === result.game_id) || null;
          const A = buyInsByGame[result.game_id] || result.total_buyin || 0;
          const O = Math.round(((result.cashout_amount || 0) - A) * 100) / 100;
          return {
            ...result,
            net_profit: O,
            game: P,
          };
        })
        .sort((_, P) => {
          const A = _.game ? new Date(_.game.date) : new Date(_.created_date);
          return (P.game ? new Date(P.game.date) : new Date(P.created_date)) - A;
        }),
    [playerResults, games, buyInsByGame],
  );
  const stats = useMemo(() => {
    const _ = Math.round(gameHistory.reduce((sum, entry) => sum + entry.net_profit, 0) * 100) / 100;
    const P = gameHistory.filter((entry) => entry.net_profit > 0).length;
    const A = gameHistory.filter((entry) => entry.net_profit < 0).length;
    const O = gameHistory.map((entry) => entry.net_profit);
    const C = O.length ? Math.max(...O) : 0;
    const N = O.length ? Math.min(...O) : 0;
    const k = [...gameHistory].reverse();
    let M = 0;
    let B = 0;
    let D = 0;
    let $ = 0;
    for (const L of k) {
      L.net_profit > 0 ? (D++, ($ = 0)) : L.net_profit < 0 ? ($++, (D = 0)) : ((D = 0), ($ = 0));
      D > M && (M = D);
      $ > B && (B = $);
    }
    let W = 0;
    for (const L of gameHistory)
      if (L.net_profit > 0) W++;
      else break;
    let K = 0;
    for (const L of gameHistory)
      if (L.net_profit < 0) K++;
      else break;
    return {
      totalProfit: _,
      wins: P,
      losses: A,
      games: gameHistory.length,
      biggestWin: C,
      biggestLoss: N,
      longestWin: M,
      longestLoss: B,
      activeWinStreak: W,
      activeLossStreak: K,
    };
  }, [gameHistory]);
  const scouting = useMemo(() => {
    const _ = gameHistory.map((entry) => buyInsByGame[entry.game_id] || entry.total_buyin || 0);
    const P = {};
    buyIns.forEach((buyIn) => {
      const $ = buyIn.player_id + '|' + buyIn.game_id;
      P[$] = (P[$] || 0) + (buyIn.amount || 0);
    });
    const A = {};
    players.forEach((player2) => {
      A[player2.id] = 0;
    });
    results.forEach((result) => {
      const $ = P[result.player_id + '|' + result.game_id] || result.total_buyin || 0;
      A[result.player_id] = (A[result.player_id] || 0) + ((result.cashout_amount || 0) - $);
    });
    const O = players
      .map((player2) => ({
        id: player2.id,
        net: A[player2.id] || 0,
      }))
      .sort((D, $) => $.net - D.net);
    const C = O.findIndex((D) => D.id === playerId) + 1;
    const N = O.length;
    const k = new Set(playerResults.map((result) => result.game_id));
    const M = games
      .filter((game) => game.status === 'finished')
      .sort((D, $) => new Date($.date) - new Date(D.date));
    let B = 0;
    for (const D of M) {
      if (k.has(D.id)) break;
      B++;
    }
    return buildScouting({
      playerId,
      playerName: player?.name,
      totalGames: stats.games,
      gameHistory,
      perGameBuyins: _,
      activeWinStreak: stats.activeWinStreak,
      activeLossStreak: stats.activeLossStreak,
      longestWin: stats.longestWin,
      longestLoss: stats.longestLoss,
      lifetimeNet: stats.totalProfit,
      wins: stats.wins,
      losses: stats.losses,
      biggestWin: stats.biggestWin,
      biggestLoss: stats.biggestLoss,
      profitRank: C,
      totalRanked: N,
      recentMissed: B,
    });
  }, [gameHistory, buyInsByGame, playerResults, buyIns, players, games, playerId, stats]);
  const cabinet = useMemo(() => {
    const _ = buildPlayerHistory({
      results,
      buyins: buyIns,
      games,
    });
    const { byPlayer } = computeAwards(_);
    const A = Object.entries(_).map(([O, C]) => ({
      id: O,
      counts: byPlayer[O] || {},
      gamesPlayed: C.length,
    }));
    return {
      counts: byPlayer[playerId] || {},
      peers: A,
      gamesPlayed: (_[playerId] || []).length,
    };
  }, [results, buyIns, games, playerId]);
  return player ? (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-4">
        <PlayerAvatar name={player.name} size="xl" />
        <div className="flex-1">
          <h1 className="text-[34px] font-bold leading-tight tracking-tight">{player.name}</h1>
          {player.phone && <p className="text-muted-foreground text-sm">{player.phone}</p>}
        </div>
        {isAdmin && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setConfirmDelete(true)}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="panel rounded-3xl p-4">
          <p className="text-xs text-muted-foreground mb-1">מאזן מצטבר</p>
          <p
            className={`text-2xl font-semibold tracking-tight ${stats.totalProfit > 0 ? 'text-primary' : stats.totalProfit < 0 ? 'text-destructive' : 'text-foreground'}`}
          >
            {formatSigned(stats.totalProfit)}
          </p>
        </div>
        <div className="panel rounded-3xl p-4">
          <p className="text-xs text-muted-foreground mb-1">משחקים</p>
          <p className="text-2xl font-semibold tracking-tight">{stats.games}</p>
        </div>
        <div className="panel rounded-3xl p-4">
          <p className="text-xs text-muted-foreground mb-1">ניצחונות</p>
          <p className="text-2xl font-semibold tracking-tight text-primary">{stats.wins}</p>
        </div>
        <div className="panel rounded-3xl p-4">
          <p className="text-xs text-muted-foreground mb-1">הפסדים</p>
          <p className="text-2xl font-semibold tracking-tight text-destructive">{stats.losses}</p>
        </div>
      </div>
      <BankrollChart gameHistory={gameHistory} />
      {gameHistory.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">סטטיסטיקות מתקדמות</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="panel rounded-3xl p-4">
              <p className="text-xs text-muted-foreground mb-1">הרווח הגבוה ביותר</p>
              <p className="text-2xl font-semibold tracking-tight text-primary">
                {stats.biggestWin > 0 ? `+₪${stats.biggestWin.toLocaleString()}` : '—'}
              </p>
            </div>
            <div className="panel rounded-3xl p-4">
              <p className="text-xs text-muted-foreground mb-1">ההפסד הגדול ביותר</p>
              <p className="text-2xl font-semibold tracking-tight text-destructive">
                {stats.biggestLoss < 0 ? `-₪${Math.abs(stats.biggestLoss).toLocaleString()}` : '—'}
              </p>
            </div>
            <div className="panel rounded-3xl p-4">
              <p className="text-xs text-muted-foreground mb-1">רצף ניצחונות ארוך ביותר</p>
              <p className="text-2xl font-semibold tracking-tight">
                {stats.longestWin} <span className="text-sm font-normal text-muted-foreground">ניצחונות</span>
              </p>
            </div>
            <div className="panel rounded-3xl p-4">
              <p className="text-xs text-muted-foreground mb-1">רצף הפסדים ארוך ביותר</p>
              <p className="text-2xl font-semibold tracking-tight">
                {stats.longestLoss} <span className="text-sm font-normal text-muted-foreground">הפסדים</span>
              </p>
            </div>
          </div>
          <div className="panel rounded-3xl p-4 flex items-center gap-3">
            {stats.activeWinStreak > 0 ? (
              <Flame className="w-5 h-5 text-primary shrink-0" />
            ) : (
              <Zap className="w-5 h-5 text-muted-foreground shrink-0" />
            )}
            <div>
              <p className="text-xs text-muted-foreground">רצף ניצחונות פעיל</p>
              {stats.activeWinStreak > 0 ? (
                <p className="font-bold text-primary">
                  {stats.activeWinStreak}
                  {' ניצחונות ברצף! 🔥'}
                </p>
              ) : (
                <p className="font-medium text-muted-foreground">אין רצף פעיל</p>
              )}
            </div>
          </div>
          <div className="space-y-2 pt-2">
            <h3 className="text-xl font-bold tracking-tight">נתונים ותחזיות</h3>
            <ScoutingReport scouting={scouting} />
          </div>
        </div>
      )}
      <div className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight">ארון תארים אישי</h2>
        <CabinetSummary
          counts={cabinet.counts}
          peers={cabinet.peers}
          gamesPlayed={cabinet.gamesPlayed}
          seed={playerId}
        />
        <PersonalTrophies counts={cabinet.counts} />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight">היסטוריית משחקים</h2>
        {gameHistory.length === 0 ? (
          <div className="panel rounded-3xl p-8 text-center text-muted-foreground text-sm">
            אין נתוני משחקים עדיין
          </div>
        ) : (
          gameHistory.map((entry) => {
            return (
              <Link
                key={entry.game_id}
                to={`/game/${entry.game_id}`}
                className="flex items-center gap-3 p-3 panel rounded-3xl hover:border-primary/30 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{entry.game?.location || 'ערב פוקר'}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3 h-3" />
                    {entry.game ? format(new Date(entry.game.date), 'dd/MM/yyyy') : '—'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {entry.net_profit > 0 ? (
                    <TrendingUp className="w-4 h-4 text-primary" />
                  ) : entry.net_profit < 0 ? (
                    <TrendingDown className="w-4 h-4 text-destructive" />
                  ) : (
                    <Minus className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span
                    className={`text-sm font-bold ${entry.net_profit > 0 ? 'text-primary' : entry.net_profit < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
                  >
                    {formatSigned(entry.net_profit)}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
            );
          })
        )}
      </div>
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="bg-card max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg text-right">מחיקת שחקן</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {'האם אתה בטוח שברצונך למחוק את '}
            <span className="font-semibold text-foreground">{player.name}</span>? פעולה זו תמחק גם את כל
            היסטוריית המשחקים שלו.
          </p>
          <div className="flex gap-3 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmDelete(false)}>
              ביטול
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={deletePlayer.isPending}
              onClick={() => deletePlayer.mutate()}
            >
              {deletePlayer.isPending ? 'מוחק...' : 'מחק שחקן'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  ) : (
    <div className="text-center p-10 text-muted-foreground" dir="rtl">
      שחקן לא נמצא
    </div>
  );
}
