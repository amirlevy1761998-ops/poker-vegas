import { Crown } from 'lucide-react';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';

const medals = [1, 2, 3];

export default function MonthChampions({ champions }) {
  const topThree = champions.slice(0, 3);
  return (
    <div className="panel rounded-3xl overflow-hidden" dir="rtl">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/40">
        <Crown className="w-4 h-4 text-amber-600" />
        <h2 className="text-sm font-semibold text-foreground">מלכי החודש — דירוג כל הזמנים</h2>
      </div>
      {topThree.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">אין עדיין מלכי חודש</p>
      ) : (
        <div className="divide-y divide-border">
          {topThree.map((champion, index) => (
            <Link
              key={champion.player_id}
              to={`/player/${champion.player_id}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 active:bg-muted/60 transition-colors"
            >
              <span className="w-5 text-center font-semibold text-muted-foreground shrink-0">
                {medals[index]}
              </span>
              <PlayerAvatar name={champion.name} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{champion.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {champion.months.slice(0, 3).join(' · ')}
                  {champion.months.length > 3 ? ` ועוד ${champion.months.length - 3}` : ''}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-muted text-foreground text-xs font-bold px-2.5 py-1">
                {champion.titles} {champion.titles === 1 ? 'זכייה' : 'זכיות'}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
