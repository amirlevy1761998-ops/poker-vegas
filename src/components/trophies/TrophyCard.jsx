import { cn } from '@/lib/utils';
import TrophyIcon from '@/components/trophies/TrophyIcon';

export default function TrophyCard({ trophy, count = 0, badgeMode = 'total', locked = false, onClick }) {
  const isNegative = trophy.tier === 'negative';
  const showBadge = badgeMode === 'total' ? count > 0 : count > 1;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : void 0}
      onClick={onClick}
      className={cn(
        'relative flex flex-col items-center gap-1 panel rounded-3xl px-3 pb-4 pt-3 text-center transition-all',
        onClick && 'hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98]',
        locked && '[&_img]:opacity-35 [&_img]:grayscale',
      )}
    >
      {showBadge && (
        <span
          className={cn(
            'absolute top-2.5 right-2.5 z-10 flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-xs font-extrabold shadow-sm',
            isNegative ? 'bg-destructive text-destructive-foreground' : 'bg-foreground text-background',
          )}
        >
          ×{count}
        </span>
      )}
      <TrophyIcon trophy={trophy} className="mb-1" />
      <span className={cn('text-[15px] font-semibold leading-tight', 'text-foreground')}>{trophy.name}</span>
      <span className={cn('text-xs leading-snug', 'text-muted-foreground')}>{trophy.subtitle}</span>
      {locked && (
        <span className="mt-0.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
          טרם נכבש
        </span>
      )}
    </Tag>
  );
}
