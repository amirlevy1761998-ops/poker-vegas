import { formatShekels } from '@/lib/money';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';
import { formatNet } from '@/lib/monthly';

const columns = [
  {
    key: 'name',
    label: 'שחקן',
  },
  {
    key: 'games',
    label: 'משחקים',
  },
  {
    key: 'buyins',
    label: 'סך קניות',
  },
  {
    key: 'net',
    label: 'נטו',
  },
];

export default function MonthTable({ rows }) {
  const [sort, setSort] = useState({
    key: 'net',
    dir: 'desc',
  });
  const sortedRows = useMemo(() => {
    const s = [...rows];
    s.sort((a, u) => {
      const { key, dir } = sort;
      const h = key === 'name' ? a.name.localeCompare(u.name, 'he') : (a[key] || 0) - (u[key] || 0);
      return dir === 'asc' ? h : -h;
    });
    return s;
  }, [rows, sort]);
  const toggleSort = (s) =>
    setSort((a) =>
      a.key === s
        ? {
            key: s,
            dir: a.dir === 'desc' ? 'asc' : 'desc',
          }
        : {
            key: s,
            dir: s === 'name' ? 'asc' : 'desc',
          },
    );
  const alignment = (s) => (s === 'name' ? 'justify-start' : s === 'net' ? 'justify-end' : 'justify-center');
  return (
    <div className="panel rounded-3xl overflow-hidden" dir="rtl">
      <div className="grid grid-cols-[1.6fr_0.8fr_1fr_1fr] gap-1 px-3 py-2.5 bg-muted/40 border-b border-border text-[11px] font-semibold text-muted-foreground">
        {columns.map((column) => (
          <button
            key={column.key}
            onClick={() => toggleSort(column.key)}
            className={`flex items-center gap-0.5 ${alignment(column.key)}`}
          >
            {column.label}
            {sort.key === column.key &&
              (sort.dir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />)}
          </button>
        ))}
      </div>
      <div className="divide-y divide-border">
        {sortedRows.map((row) => (
          <Link
            key={row.player_id}
            to={`/player/${row.player_id}`}
            className="grid grid-cols-[1.6fr_0.8fr_1fr_1fr] gap-1 px-3 py-2.5 items-center hover:bg-muted/40 active:bg-muted/60 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <PlayerAvatar name={row.name} size="sm" />
              <span className="text-sm font-medium text-foreground truncate">{row.name}</span>
            </div>
            <span className="text-center text-sm text-muted-foreground tabular-nums">{row.games}</span>
            <span className="text-center text-sm text-foreground tabular-nums">
              {formatShekels(row.buyins)}
            </span>
            <span
              className={`text-left text-sm font-bold tabular-nums ${row.net > 0 ? 'text-primary' : row.net < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {formatNet(row.net)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
