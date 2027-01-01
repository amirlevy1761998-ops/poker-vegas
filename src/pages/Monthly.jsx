import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/db';
import { buildMonthly, monthlyChampions } from '@/lib/monthly';
import { CalendarRange } from 'lucide-react';
import MonthPicker from '@/components/monthly/MonthPicker';
import MonthSummary from '@/components/monthly/MonthSummary';
import MonthChart from '@/components/monthly/MonthChart';
import MonthTable from '@/components/monthly/MonthTable';
import MonthChampions from '@/components/monthly/MonthChampions';

const alwaysFresh = {
  staleTime: 0,
  refetchOnMount: 'always',
};

export default function Monthly() {
  const [selectedMonth, setSelectedMonth] = useState(null);
  const { data: games = [], isLoading: loadingGames } = useQuery({
    queryKey: ['monthly', 'games'],
    queryFn: () => db.entities.Game.list('-date'),
    ...alwaysFresh,
  });
  const { data: players = [], isLoading: loadingPlayers } = useQuery({
    queryKey: ['monthly', 'players'],
    queryFn: () => db.entities.Player.list('-created_date'),
    ...alwaysFresh,
  });
  const { data: results = [], isLoading: loadingResults } = useQuery({
    queryKey: ['monthly', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
    ...alwaysFresh,
  });
  const { data: buyIns = [], isLoading: loadingBuyIns } = useQuery({
    queryKey: ['monthly', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
    ...alwaysFresh,
  });
  const monthly = useMemo(
    () =>
      buildMonthly({
        games,
        players,
        results,
        buyins: buyIns,
      }),
    [games, players, results, buyIns],
  );
  const activeMonth =
    selectedMonth && monthly.monthKeys.includes(selectedMonth) ? selectedMonth : monthly.monthKeys[0];
  const monthData = useMemo(
    () => (activeMonth ? monthly.byMonth[activeMonth] : null),
    [monthly, activeMonth],
  );
  const champions = useMemo(() => monthlyChampions(monthly.byMonth, monthly.monthKeys), [monthly]);
  const isLoading = loadingGames || loadingPlayers || loadingResults || loadingBuyIns;
  return (
    <div className="space-y-5" dir="rtl">
      <div>
        <h1 className="text-[34px] font-bold leading-tight tracking-tight flex items-center gap-2 text-foreground">
          <CalendarRange className="w-6 h-6 text-primary" />
          ניתוח חודשי
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">סיכום ביצועים לפי חודש</p>
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : monthly.monthKeys.length ? (
        <>
          <MonthPicker months={monthly.monthKeys} activeKey={activeMonth} onChange={setSelectedMonth} />
          <MonthSummary data={monthData} />
          <MonthChart rows={monthData.rows} />
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight">דף חלק בכל חודש</h2>
            <MonthTable rows={monthData.rows} />
          </div>
          <MonthChampions champions={champions} />
        </>
      ) : (
        <div className="panel rounded-3xl p-12 text-center">
          <CalendarRange className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">אין משחקים מתועדים עדיין</p>
        </div>
      )}
    </div>
  );
}
