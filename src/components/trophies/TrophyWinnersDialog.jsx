import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import TrophyIcon from '@/components/trophies/TrophyIcon';
import PlayerAvatar from '@/components/PlayerAvatar';

export default function TrophyWinnersDialog({ trophy, winners = [], playerById = {}, open, onOpenChange }) {
  if (!trophy) return null;
  const sortedWinners = [...winners].sort((s, a) => a.count - s.count);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm bg-card" dir="rtl">
        <DialogHeader>
          <div className="flex flex-col items-center gap-2">
            <TrophyIcon trophy={trophy} className="h-52 w-52 duration-500 animate-in zoom-in-75" />
            <div className="text-center">
              <DialogTitle className="text-2xl">{trophy.name}</DialogTitle>
              <p className="text-sm text-muted-foreground mt-0.5">{trophy.subtitle}</p>
            </div>
          </div>
        </DialogHeader>
        <div className="max-h-[32vh] overflow-y-auto space-y-2 -mt-1">
          {sortedWinners.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              אף שחקן לא השיג את התואר הזה עדיין
            </p>
          ) : (
            sortedWinners.map(({ playerId, count }) => {
              return (
                <div
                  key={playerId}
                  className="flex items-center gap-3 rounded-2xl bg-secondary p-2.5"
                >
                  <PlayerAvatar name={playerById[playerId]?.name} size="sm" />
                  <span className="flex-1 truncate text-sm font-medium">
                    {playerById[playerId]?.name || 'שחקן'}
                  </span>
                  <span className="rounded-full bg-card px-3 py-1 text-sm font-semibold text-foreground">
                    ×{count}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
