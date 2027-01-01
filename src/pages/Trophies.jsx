import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/db';
import { allTrophies, buildPlayerHistory, computeAwards, trophyCategories } from '@/lib/trophies';
import TrophyCard from '@/components/trophies/TrophyCard';
import TrophyWinnersDialog from '@/components/trophies/TrophyWinnersDialog';

function useTrophyData() {
  const playersQuery = useQuery({
    queryKey: ['trophy', 'players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const gamesQuery = useQuery({
    queryKey: ['trophy', 'games'],
    queryFn: () => db.entities.Game.list('-date'),
  });
  const resultsQuery = useQuery({
    queryKey: ['trophy', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const buyInsQuery = useQuery({
    queryKey: ['trophy', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const players = playersQuery.data || [];
  const games = gamesQuery.data || [];
  const results = resultsQuery.data || [];
  const buyIns = buyInsQuery.data || [];
  const awards = useMemo(
    () =>
      computeAwards(
        buildPlayerHistory({
          results,
          buyins: buyIns,
          games,
        }),
      ),
    [results, buyIns, games],
  );
  return {
    isLoading:
      playersQuery.isLoading || gamesQuery.isLoading || resultsQuery.isLoading || buyInsQuery.isLoading,
    players,
    awards,
  };
}

export default function Trophies() {
  const { isLoading, players, awards } = useTrophyData();
  const [activeTrophy, setActiveTrophy] = useState(null);
  const playerById = useMemo(
    () => Object.fromEntries(players.map((player) => [player.id, player])),
    [players],
  );
  const conquered = allTrophies.filter((trophy) => {
    return (awards.byTrophy[trophy.id]?.total || 0) > 0;
  }).length;
  const winners = useMemo(() => {
    if (!activeTrophy) return [];
    const u = awards.byTrophy[activeTrophy.id];
    return u
      ? Object.entries(u.winners).map(([f, d]) => ({
          playerId: f,
          count: d,
        }))
      : [];
  }, [activeTrophy, awards]);
  return isLoading ? (
    <div className="space-y-4">
      <div className="h-8 w-40 rounded-lg bg-muted animate-pulse" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {Array.from({
          length: 8,
        }).map((u, f) => (
          <div key={f} className="h-32 rounded-2xl bg-muted animate-pulse" />
        ))}
      </div>
    </div>
  ) : (
    <div className="space-y-7" dir="rtl">
      <div className="space-y-1">
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">ארון התארים</h1>
        <p className="text-sm text-muted-foreground">
          כל התארים האפשריים בשולחן, לפי קטגוריה. הקש על תואר כדי לראות מי זכה בו וכמה פעמים.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            {conquered}
            {' מתוך '}
            {allTrophies.length}
            {' תארים נכבשו'}
          </span>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            {players.length}
            {' שחקנים בשולחן'}
          </span>
        </div>
      </div>
      {trophyCategories.map((category) => {
        const f = category.trophies.filter((trophy) => {
          return (awards.byTrophy[trophy.id]?.total || 0) > 0;
        }).length;
        return (
          <section key={category.id} className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-bold">{category.title}</h2>
              <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                {f}/{category.trophies.length}
              </span>
            </div>
            <p className="text-xs text-muted-foreground -mt-1.5">{category.description}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {category.trophies.map((trophy) => {
                const h = awards.byTrophy[trophy.id]?.total || 0;
                return (
                  <TrophyCard
                    key={trophy.id}
                    trophy={trophy}
                    count={h}
                    badgeMode="total"
                    locked={h === 0}
                    onClick={() => setActiveTrophy(trophy)}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
      <TrophyWinnersDialog
        trophy={activeTrophy}
        winners={winners}
        playerById={playerById}
        open={!!activeTrophy}
        onOpenChange={(isOpen) => !isOpen && setActiveTrophy(null)}
      />
    </div>
  );
}
