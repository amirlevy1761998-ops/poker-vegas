import { formatShekels, formatSigned } from '@/lib/money';
import {
  Activity,
  Coins,
  Flame,
  Lock,
  Meh,
  Minus,
  OctagonAlert,
  Snowflake,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react';

const toneStyles = {
  fire: {
    cls: 'bg-primary/10 text-primary border-transparent',
    Icon: Flame,
  },
  ice: {
    cls: 'bg-sky-400/10 text-sky-700 border-transparent',
    Icon: Snowflake,
  },
  tilt: {
    cls: 'bg-destructive/10 text-destructive border-transparent',
    Icon: TriangleAlert,
  },
  amber: {
    cls: 'bg-amber-100 text-amber-900 border-transparent',
    Icon: TriangleAlert,
  },
  neutral: {
    cls: 'bg-muted text-muted-foreground border-border',
    Icon: Meh,
  },
};

export default function ScoutingReport({ scouting }) {
  if (!scouting || !scouting.eligible)
    return (
      <div
        className="rounded-xl border border-dashed border-border bg-muted/40 p-4 flex items-center gap-3 text-sm text-muted-foreground"
        dir="rtl"
      >
        <Lock className="w-4 h-4 shrink-0" />
        <span>נדרשים לפחות 10 משחקים לפתיחת ניתוח ותחזית אישית</span>
      </div>
    );
  const { avgBuyin, highRoller, projectedNet, archetype, forecastText } = scouting;
  const toneStyle = toneStyles[archetype.tone] || toneStyles.neutral;
  const ToneIcon = toneStyle.Icon;
  const isPositive = projectedNet > 0;
  const isNegative = projectedNet < 0;
  return (
    <div className="space-y-3" dir="rtl">
      <div className="panel rounded-3xl p-4 flex items-center gap-3 flex-wrap">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Coins className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground">ממוצע קניות למשחק</p>
          <p className="text-xl font-bold text-foreground">{formatShekels(avgBuyin)}</p>
        </div>
        {highRoller && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-destructive/10 px-3 py-1.5 text-xs font-bold text-destructive">
            <OctagonAlert className="w-3.5 h-3.5 shrink-0" />
            התראה חריגה
          </span>
        )}
      </div>
      <div className="panel rounded-3xl p-4 flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isPositive ? 'bg-primary/10' : isNegative ? 'bg-destructive/10' : 'bg-muted'}`}
        >
          {isPositive ? (
            <TrendingUp className="w-5 h-5 text-primary" />
          ) : isNegative ? (
            <TrendingDown className="w-5 h-5 text-destructive" />
          ) : (
            <Minus className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">צפי למשחק הבא</p>
          <p
            className={`text-xl font-bold ${isPositive ? 'text-primary' : isNegative ? 'text-destructive' : 'text-foreground'}`}
          >
            {formatSigned(projectedNet)}
          </p>
        </div>
      </div>
      <div className="panel rounded-3xl p-4 space-y-3">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${toneStyle.cls}`}
        >
          <ToneIcon className="w-3.5 h-3.5 shrink-0" />
          {archetype.text}
        </div>
        <div className="flex items-start gap-2">
          <Activity className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">{forecastText}</p>
        </div>
      </div>
    </div>
  );
}
