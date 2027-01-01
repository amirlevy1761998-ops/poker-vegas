import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNet } from '@/lib/monthly';

export default function MonthChart({ rows }) {
  if (!rows.length) return null;
  const sortedRows = [...rows].sort((n, r) => r.net - n.net);
  return (
    <div className="panel rounded-3xl p-4" dir="rtl">
      <h2 className="text-sm font-semibold text-muted-foreground mb-3">רווח/הפסד לפי שחקן</h2>
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={Math.max(160, sortedRows.length * 34)}>
          <BarChart
            data={sortedRows}
            layout="vertical"
            margin={{
              top: 4,
              right: 12,
              bottom: 4,
              left: 8,
            }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={82}
              tick={{
                fontSize: 13,
                fill: 'hsl(var(--muted-foreground))',
              }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(n) => [formatNet(Number(n)), 'נטו']}
              cursor={{
                fill: 'hsl(var(--foreground) / 0.05)',
              }}
              contentStyle={{
                direction: 'rtl',
                fontSize: 12,
                borderRadius: 10,
                background: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                color: 'hsl(var(--foreground))',
              }}
            />
            <ReferenceLine x={0} stroke="hsl(var(--border))" />
            <Bar isAnimationActive={false} dataKey="net" radius={10} maxBarSize={18} barSize={16}>
              {sortedRows.map((row, index) => (
                <Cell key={index} fill={row.net >= 0 ? 'hsl(var(--primary))' : 'hsl(var(--destructive))'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
