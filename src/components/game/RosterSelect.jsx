import { formatShekels } from '@/lib/money';
import { useState } from 'react';
import { ArrowRight, Play, Square, SquareCheckBig } from 'lucide-react';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function RosterSelect({ players, form, onCancel, onLaunch, isLaunching }) {
  const [roster, setRoster] = useState(() =>
    Object.fromEntries(
      players.map((player) => [
        player.id,
        {
          selected: false,
          amount: form.base_buyin || 100,
        },
      ]),
    ),
  );
  const togglePlayer = (g) =>
    setRoster((S) => ({
      ...S,
      [g]: {
        ...S[g],
        selected: !S[g].selected,
      },
    }));
  const setAmount = (g, S) =>
    setRoster((v) => ({
      ...v,
      [g]: {
        ...v[g],
        amount: S,
      },
    }));
  const selectedPlayers = players.filter((player) => {
    return roster[player.id]?.selected;
  });
  const canLaunch =
    selectedPlayers.length > 0 &&
    selectedPlayers.every((player) => {
      return Number(roster[player.id]?.amount) > 0;
    });
  const openingPot = selectedPlayers.reduce((sum, player) => {
    return sum + (Number(roster[player.id]?.amount) || 0);
  }, 0);
  const launch = () => {
    const g = selectedPlayers.map((player) => ({
      player_id: player.id,
      amount: Number(roster[player.id].amount),
    }));
    onLaunch(g);
  };
  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-col items-start">
        <div className="pl-10">
          <h2 className="text-xl font-bold text-foreground">הרכב שחקנים</h2>
          <p className="text-muted-foreground text-sm mt-0.5">בחר מי משתתף הלילה ועדכן קניה ראשונית</p>
        </div>
        <button
          onClick={onCancel}
          className="flex h-11 items-center gap-1 text-[15px] text-accent hover:text-foreground transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          {' חזור'}
        </button>
      </div>
      <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
        {players.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">
            אין שחקנים במערכת — צור שחקנים תחילה
          </p>
        )}
        {players.map((player) => {
          const S = !!roster[player.id]?.selected;
          return (
            <div
              key={player.id}
              className={`flex min-h-[64px] items-center gap-3 px-3 py-2 rounded-3xl border transition-all cursor-pointer select-none
                ${S ? 'border-accent/40 bg-accent/10' : 'border-transparent bg-secondary'}`}
              onClick={() => togglePlayer(player.id)}
            >
              <div className={`shrink-0 transition-colors ${S ? 'text-accent' : 'text-muted-foreground'}`}>
                {S ? <SquareCheckBig className="w-5 h-5" /> : <Square className="w-5 h-5" />}
              </div>
              <PlayerAvatar name={player.name} size="sm" />
              <span className={`flex-1 font-medium text-sm ${S ? 'text-foreground' : 'text-foreground/80'}`}>
                {player.name}
              </span>
              {S && (
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="flex items-center gap-1 shrink-0"
                >
                  <span className="text-xs text-muted-foreground">₪</span>
                  <Input
                    type="number"
                    value={roster[player.id]?.amount ?? ''}
                    onChange={(event) => setAmount(player.id, event.target.value)}
                    className="w-20 h-11 text-center font-bold bg-card text-sm rounded-xl"
                    min={1}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="border-t border-border pt-4 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {selectedPlayers.length}
            {' שחקנים נבחרו'}
          </span>
          {selectedPlayers.length > 0 && (
            <span className="font-bold text-primary">סיר פתיחה: {formatShekels(openingPot)}</span>
          )}
        </div>
        <Button
          onClick={launch}
          disabled={!canLaunch || isLaunching}
          className="w-full h-12 text-base font-semibold active:scale-95 transition-all gap-2"
        >
          <Play className="w-4 h-4" />
          {isLaunching ? 'מתחיל משחק...' : 'התחל משחק!'}
        </Button>
      </div>
    </div>
  );
}
