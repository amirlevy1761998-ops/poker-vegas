import { useMemo } from 'react';
import { allTrophies } from '@/lib/trophies';
import TrophyCard from '@/components/trophies/TrophyCard';

const tierOrder = (trophy) => (trophy.tier === 'negative' ? -1 : trophy.tier);

export default function PersonalTrophies({ counts = {} }) {
  const earned = useMemo(
    () =>
      allTrophies
        .filter((trophy) => (counts[trophy.id] || 0) > 0)
        .map((trophy) => ({
          ...trophy,
          count: counts[trophy.id],
        }))
        .sort((n, r) => {
          const i = tierOrder(n);
          const o = tierOrder(r);
          return o !== i
            ? o - i
            : r.count !== n.count
              ? r.count - n.count
              : n.name.localeCompare(r.name, 'he');
        }),
    [counts],
  );
  return earned.length ? (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {earned.map((trophy) => (
        <TrophyCard key={trophy.id} trophy={trophy} count={trophy.count} badgeMode="player" />
      ))}
    </div>
  ) : (
    <div className="rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
      עדיין אין תארים בארון — הראשונים כבר בדרך
    </div>
  );
}
