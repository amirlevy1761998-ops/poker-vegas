import { formatShekels } from '@/lib/money';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';
import { db } from '@/lib/db';
import { buildMonthly, formatNet } from '@/lib/monthly';

function SectionLink({ title, to }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold">{title}</h2>
      <Link to={to} className="flex h-11 items-center gap-1 text-sm font-semibold text-accent">
        לכל הטבלה
        <ChevronLeft className="h-4 w-4" />
      </Link>
    </div>
  );
}

// Latest month's standings and the last finished game, from the same numbers as the full screens.
export default function HomeHighlights({ games, players }) {
  const { data: results = [] } = useQuery({
    queryKey: ['results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [] } = useQuery({
    queryKey: ['buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const month = useMemo(() => {
    const { monthKeys, byMonth } = buildMonthly({ games, players, results, buyins: buyIns });
    return byMonth[monthKeys[0]];
  }, [games, players, results, buyIns]);
  const lastGame = games.find((game) => game.status === 'finished');
  if (!month?.rows.length || !lastGame) return null;

  const lastPot = buyIns
    .filter((buyIn) => buyIn.game_id === lastGame.id)
    .reduce((sum, buyIn) => sum + (buyIn.amount || 0), 0);

  return (
    <>
      <section>
        <SectionLink title={`המובילים, ${month.label}`} to="/monthly" />
        <ol className="divide-y divide-border panel rounded-3xl px-4">
          {month.rows.slice(0, 3).map((row, index) => (
            <li key={row.player_id}>
              <Link
                to={`/player/${row.player_id}`}
                className="flex items-center gap-3 py-3 active:opacity-60"
              >
                <span
                  className={`w-5 text-center text-xl font-bold ${index === 0 ? 'text-foreground' : 'text-muted-foreground'}`}
                >
                  {index + 1}
                </span>
                <PlayerAvatar name={row.name} size="md" />
                <span className="min-w-0 flex-1 truncate font-semibold">{row.name}</span>
                <span
                  dir="ltr"
                  className={`font-bold tabular-nums ${row.net > 0 ? 'text-primary' : row.net < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
                >
                  {formatNet(row.net)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <Link
        to={`/game/${lastGame.id}`}
        className="panel flex items-center justify-between gap-3 rounded-3xl p-4 active:opacity-60"
      >
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            המשחק האחרון, {format(new Date(lastGame.date), 'dd/MM/yyyy')}
          </p>
          <p className="truncate font-bold">{lastGame.location || 'ערב פוקר'}</p>
        </div>
        <p className="shrink-0 text-2xl font-bold tracking-tight">{formatShekels(lastPot)}</p>
      </Link>
    </>
  );
}
