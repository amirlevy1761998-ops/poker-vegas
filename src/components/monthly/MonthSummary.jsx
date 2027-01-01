import { formatShekels } from '@/lib/money';
import { Gamepad2, Trophy, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';
import { formatNet } from '@/lib/monthly';

export default function MonthSummary({ data }) {
  const winner = data.playerOfMonth;
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2 panel rounded-3xl p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
          <Trophy className="w-5 h-5 text-amber-600" />
        </div>
        {winner ? (
          <Link to={`/player/${winner.player_id}`} className="flex-1 min-w-0 flex items-center gap-3">
            <PlayerAvatar name={winner.name} size="md" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">שחקן החודש</p>
              <p className="font-bold text-sm text-foreground truncate">{winner.name}</p>
              <p className="text-xs font-bold text-primary">
                {formatNet(winner.net)}
                {' · '}
                {winner.games}
                {' משחקים'}
              </p>
            </div>
          </Link>
        ) : (
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">שחקן החודש</p>
            <p className="font-bold text-sm text-muted-foreground">אין זוכה החודש</p>
          </div>
        )}
      </div>
      <div className="panel rounded-3xl p-4">
        <Gamepad2 className="w-4 h-4 text-primary mb-1.5" />
        <p className="text-xs text-muted-foreground">כמות משחקים בחודש</p>
        <p className="text-xl font-bold text-foreground">{data.gameCount}</p>
      </div>
      <div className="panel rounded-3xl p-4">
        <Wallet className="w-4 h-4 text-primary mb-1.5" />
        <p className="text-xs text-muted-foreground">סך קופות חודשי</p>
        <p className="text-xl font-bold text-foreground">{formatShekels(data.totalPot)}</p>
      </div>
    </div>
  );
}
