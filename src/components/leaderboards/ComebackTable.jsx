import { useMemo } from 'react';
import { Coins } from 'lucide-react';
import PlayerAvatar from '@/components/PlayerAvatar';

const medals = [1, 2, 3];

export default function ComebackTable({ games, players, results, buyins: buyIns }) {
  const winners = useMemo(() => {
    const o = {};
    buyIns.forEach((buyIn) => {
      const f = `${buyIn.player_id}|${buyIn.game_id}`;
      o[f] = (o[f] || 0) + (buyIn.amount || 0);
    });
    const s = new Set(games.filter((game) => game.status === 'finished').map((game) => game.id));
    const a = {};
    results
      .filter((result) => s.has(result.game_id))
      .forEach((result) => {
        const f = o[`${result.player_id}|${result.game_id}`] || result.total_buyin || 0;
        f >= 1e3 &&
          (result.cashout_amount || 0) > f &&
          (a[result.player_id] = (a[result.player_id] || 0) + 1);
      });
    return Object.entries(a)
      .map(([u, f]) => ({
        playerId: u,
        count: f,
      }))
      .sort((u, f) => f.count - u.count)
      .slice(0, 5);
  }, [games, results, buyIns]);
  return (
    <div className="panel rounded-3xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Coins className="w-5 h-5 text-accent" />
        <h2 className="font-bold text-lg">
          קם לתחייה
          <span className="block text-xs font-normal text-muted-foreground">
            (שחקן שקנה ב־1,000 ₪ ומעלה וסיים את הערב ברווח)
          </span>
        </h2>
      </div>
      {winners.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">אין נתונים עדיין</p>
      ) : (
        <div className="divide-y divide-border">
          {winners.map((winner, index) => {
            const a = players.find((player) => player.id === winner.playerId)?.name || '?';
            return (
              <div key={winner.playerId} className="flex items-center gap-3 py-3">
                <span className="w-5 text-center text-sm font-bold text-muted-foreground">
                  {medals[index] || index + 1}
                </span>
                <PlayerAvatar name={a} size="sm" />
                <span className="flex-1 min-w-0 text-sm font-medium">{a}</span>
                <span className="text-sm font-bold text-primary">
                  {winner.count === 1 ? 'פעם אחת' : `${winner.count} פעמים`}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
