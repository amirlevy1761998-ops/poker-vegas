import { monthLabel } from '@/lib/monthly';

export default function MonthPicker({ months, activeKey, onChange }) {
  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
      dir="rtl"
    >
      {months.map((month) => (
        <button
          key={month}
          onClick={() => onChange(month)}
          className={`shrink-0 rounded-full h-11 px-4 text-sm font-medium border transition-all active:scale-95 ${month === activeKey ? 'bg-foreground text-background border-foreground' : 'bg-white/70 text-foreground border-transparent hover:border-primary/30'}`}
        >
          {monthLabel(month)}
        </button>
      ))}
    </div>
  );
}
