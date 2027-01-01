import { useMemo } from 'react';
import { rateCabinet } from '@/lib/trophies';
import { cn } from '@/lib/utils';

const toneStyles = {
  muted: 'bg-muted text-muted-foreground',
  primary: 'bg-primary/10 text-primary',
  gold: 'bg-amber-100 text-amber-900',
  legend: 'bg-foreground text-background shadow-sm',
};

const tierColumns = [
  {
    key: 'bronze',
    label: 'ברונזה',
    cls: 'text-[#9A5B2B]',
  },
  {
    key: 'silver',
    label: 'כסף',
    cls: 'text-[#6B7280]',
  },
  {
    key: 'gold',
    label: 'זהב',
    cls: 'text-[#9A6B00]',
  },
  {
    key: 'elite',
    label: 'יוקרה',
    cls: 'text-[#1D1D1F]',
  },
  {
    key: 'shame',
    label: 'אדומים',
    cls: 'text-[#D70015]',
  },
];

export default function CabinetSummary({ counts = {}, peers = [], gamesPlayed = 0, seed = '' }) {
  const rating = useMemo(
    () =>
      rateCabinet(counts, {
        peers,
        gamesPlayed,
        seed,
      }),
    [counts, peers, gamesPlayed, seed],
  );
  return (
    <div className="space-y-3 panel rounded-3xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">סך התארים (בקיזוז אדומים)</p>
          <p className="text-[34px] font-bold leading-tight tracking-tight leading-tight text-right">
            <span dir="ltr">{rating.total}</span>
          </p>
          {rating.peerCount >= 3 && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {'מקום '}
              {rating.position}
              {' מתוך '}
              {rating.peerCount}
              {' · '}
              {rating.gamesPlayed}
              {' משחקים'}
            </p>
          )}
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold',
            toneStyles[rating.tone] || toneStyles.muted,
          )}
        >
          {rating.title}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{rating.description}</p>
      <div className="grid grid-cols-5 gap-2">
        {tierColumns.map(({ key, label, cls }) => (
          <div key={key} className="rounded-lg bg-muted/50 px-1 py-2 text-center">
            <p className={cn('text-base font-bold leading-tight', cls)}>
              <span dir="ltr">{key === 'shame' && rating[key] > 0 ? `-${rating[key]}` : rating[key]}</span>
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
