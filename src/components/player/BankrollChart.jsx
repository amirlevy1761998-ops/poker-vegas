import { formatSigned } from '@/lib/money';
import { format } from 'date-fns';
import {
  CartesianGrid,
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const value = payload[0].value;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs" dir="rtl">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p
        className={`font-bold text-sm ${value > 0 ? 'text-primary' : value < 0 ? 'text-destructive' : 'text-foreground'}`}
      >
        {formatSigned(value)}
      </p>
    </div>
  );
};

export default function BankrollChart({ gameHistory }) {
  if (!gameHistory || gameHistory.length < 2) return null;
  const getDate = (a) => {
    return a.game?.date || a.created_date || null;
  };
  const getTime = (a) => {
    const u = getDate(a);
    const f = u ? new Date(u).getTime() : 0;
    return Number.isNaN(f) ? 0 : f;
  };
  const sorted = [...gameHistory].sort((a, u) => getTime(a) - getTime(u));
  let runningTotal = 0;
  const data = sorted.map((a, index) => {
    runningTotal += a.net_profit || 0;
    const f = getDate(a);
    return {
      name: f ? format(new Date(f), 'dd/MM') : '—',
      game: index + 1,
      cumulative: runningTotal,
    };
  });
  const isPositive = data[data.length - 1].cumulative >= 0;
  const lineColor = isPositive ? 'hsl(var(--primary))' : 'hsl(var(--destructive))';
  return (
    <div className="panel rounded-3xl p-4">
      <h2 className="text-xl font-bold tracking-tight mb-4">מסלול הבנקרול</h2>
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart
            data={data}
            margin={{
              top: 8,
              right: 8,
              bottom: 0,
              left: 0,
            }}
          >
            <defs>
              <linearGradient id="bankroll" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={lineColor} stopOpacity={0.32} />
                <stop offset="1" stopColor={lineColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="name"
              tick={{
                fontSize: 12,
                fill: 'hsl(var(--muted-foreground))',
              }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{
                fontSize: 12,
                fill: 'hsl(var(--muted-foreground))',
              }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `${value < 0 ? '-' : ''}₪${Math.abs(value).toLocaleString('en-US')}`}
              width={56}
            />
            <ReferenceLine y={0} stroke="hsl(var(--border))" strokeWidth={1.5} />
            <Tooltip content={<ChartTooltip />} />
            <Area
              fill="url(#bankroll)"
              isAnimationActive={false}
              type="monotone"
              dataKey="cumulative"
              stroke={lineColor}
              strokeWidth={3}
              dot={false}
              activeDot={{
                r: 5,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
