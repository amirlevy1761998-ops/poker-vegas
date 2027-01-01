import { calculateTransfers } from '@/lib/settlement';
import { MoveLeft } from 'lucide-react';
import PlayerAvatar from '@/components/PlayerAvatar';

export default function DebtSettlement({ results, players }) {
  const transfers = calculateTransfers(results);
  return transfers.length === 0 ? (
    <div className="text-center py-4 text-muted-foreground text-sm">כולם מסולקים! אין העברות כספיות.</div>
  ) : (
    <div className="space-y-3">
      {transfers.map((transfer, index) => {
        const o = players.find((player) => player.id === transfer.from);
        const s = players.find((player) => player.id === transfer.to);
        return (
          <div key={index} className="rounded-3xl bg-secondary p-4 space-y-2">
            <div className="flex items-center gap-2">
              <PlayerAvatar name={o?.name || '?'} size="sm" />
              <div className="flex-1 flex items-center gap-1 min-w-0">
                <span className="text-sm font-bold text-destructive truncate">{o?.name}</span>
                <MoveLeft className="mx-1 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="text-sm font-bold text-primary truncate">{s?.name}</span>
              </div>
              <PlayerAvatar name={s?.name || '?'} size="sm" />
            </div>
            <div className="text-center">
              <span className="text-3xl font-semibold tracking-tight text-foreground">
                ₪{transfer.amount}
              </span>
              <p className="text-xs text-muted-foreground mt-0.5">
                {o?.name}
                {' משלם ל-'}
                {s?.name}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
