import { formatShekels, formatSigned } from '@/lib/money';
import { useCallback, useState } from 'react';
import { format } from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import PullToRefresh from '@/components/PullToRefresh';
import { CircleCheck, Pencil, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const emptyForm = () => ({
  date: format(new Date(), 'yyyy-MM-dd'),
  location: '',
  base_buyin: 100,
});

export default function ControlCenter() {
  const queryClient = useQueryClient();
  const [editingGame, setEditingGame] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [rows, setRows] = useState([]);
  const { data: games = [], refetch: refetchGames } = useQuery({
    queryKey: ['control-center', 'games'],
    queryFn: () => db.entities.Game.list('-date'),
  });
  const { data: players = [], refetch: refetchPlayers } = useQuery({
    queryKey: ['control-center', 'players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const { data: results = [], refetch: refetchResults } = useQuery({
    queryKey: ['control-center', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [], refetch: refetchBuyIns } = useQuery({
    queryKey: ['control-center', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const refreshAll = useCallback(async () => {
    await Promise.all([refetchGames(), refetchPlayers(), refetchResults(), refetchBuyIns()]);
  }, [refetchGames, refetchPlayers, refetchResults, refetchBuyIns]);
  const finishedGames = games.filter((game) => game.status === 'finished');
  const audits = finishedGames.map((game) => {
    const F = buyIns.filter((buyIn) => buyIn.game_id === game.id);
    const Y = results.filter((result) => result.game_id === game.id);
    const V = F.reduce((sum, se) => sum + (se.amount || 0), 0);
    const I = Y.reduce((sum, se) => sum + (se.cashout_amount || 0), 0);
    const U = Y.length > 0 ? Math.round((I - V) * 100) / 100 : 0;
    const ee = Y.length > 0 && Math.abs(U) >= 1;
    return {
      game,
      gameBuyins: F,
      gameResults: Y,
      totalBuyinsAmount: V,
      totalCashoutsAmount: I,
      discrepancy: U,
      isMismatched: ee,
    };
  });
  const mismatched = audits.filter((audit) => audit.isMismatched);
  const totalBuyIns = audits.reduce((sum, audit) => sum + audit.totalBuyinsAmount, 0);
  const totalCashouts = audits.reduce((sum, audit) => sum + audit.totalCashoutsAmount, 0);
  const globalGap = Math.round((totalCashouts - totalBuyIns) * 100) / 100;
  const hasGlobalGap = Math.abs(globalGap) >= 1;
  const openEdit = async (q) => {
    const [F, Y] = await Promise.all([
      db.entities.BuyIn.filter({
        game_id: q.id,
      }),
      db.entities.GameResult.filter({
        game_id: q.id,
      }),
    ]);
    const I = [...new Set(F.map((U) => U.player_id))].map((U) => {
      const ee = F.filter((se) => se.player_id === U);
      const ue = Y.find((se) => se.player_id === U);
      return {
        playerId: U,
        buyin: String(ee.reduce((sum, ge) => sum + (ge.amount || 0), 0)),
        cashout: ue ? String(ue.cashout_amount) : '',
      };
    });
    setForm({
      date: q.date,
      location: q.location || '',
      base_buyin: q.base_buyin,
    });
    setRows(
      I.length
        ? I
        : [
            {
              playerId: '',
              buyin: '',
              cashout: '',
            },
          ],
    );
    setEditingGame(q);
    setDialogOpen(true);
  };
  const updateGame = useMutation({
    mutationFn: async () => {
      await db.entities.Game.update(editingGame.id, {
        date: form.date,
        location: form.location,
        base_buyin: Number(form.base_buyin),
      });
      const q = rows.filter((row) => row.playerId && row.buyin && row.cashout);
      const [F, Y] = await Promise.all([
        db.entities.BuyIn.filter({
          game_id: editingGame.id,
        }),
        db.entities.GameResult.filter({
          game_id: editingGame.id,
        }),
      ]);
      await Promise.all([
        ...F.map((I) => db.entities.BuyIn.delete(I.id)),
        ...Y.map((I) => db.entities.GameResult.delete(I.id)),
      ]);
      const V = new Date(form.date).toISOString();
      await db.entities.BuyIn.bulkCreate(
        q.map((I) => ({
          game_id: editingGame.id,
          player_id: I.playerId,
          amount: Number(I.buyin),
          payment_method: 'cash',
          rebuy_number: 1,
          timestamp: V,
        })),
      );
      await db.entities.GameResult.bulkCreate(
        q.map((I) => ({
          game_id: editingGame.id,
          player_id: I.playerId,
          cashout_amount: Number(I.cashout),
          total_buyin: Number(I.buyin),
          net_profit: Number(I.cashout) - Number(I.buyin),
        })),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['control-center'],
      });
      queryClient.invalidateQueries({
        queryKey: ['past-games'],
      });
      setDialogOpen(false);
      setEditingGame(null);
      setForm(emptyForm());
      setRows([]);
    },
  });
  const addRow = () =>
    setRows([
      ...rows,
      {
        playerId: '',
        buyin: '',
        cashout: '',
      },
    ]);
  const removeRow = (q) => setRows(rows.filter((row, index) => index !== q));
  const updateRow = (q, F, Y) => {
    const V = [...rows];
    V[q] = {
      ...V[q],
      [F]: Y,
    };
    setRows(V);
  };
  const editedBuyIns = rows.reduce((sum, row) => sum + (Number(row.buyin) || 0), 0);
  const editedCashouts = rows.reduce((sum, row) => sum + (Number(row.cashout) || 0), 0);
  const isBalanced = Math.abs(editedBuyIns - editedCashouts) < 0.01;
  return (
    <PullToRefresh onRefresh={refreshAll}>
      <div className="space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[34px] font-bold leading-tight tracking-tight text-foreground">מרכז בקרה</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {finishedGames.length}
              {' משחקים מנוטרים'}
            </p>
          </div>
          <button
            onClick={refreshAll}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary px-3 py-2 rounded-xl hover:bg-primary/8 transition-all active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            רענן
          </button>
        </div>
        <div className="panel rounded-3xl p-5">
          <p className="text-xs font-semibold text-muted-foreground mb-4">ביקורת פיננסית כוללת</p>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-secondary rounded-2xl p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">סך כל הקופות שהוזנו</p>
              <p className="text-2xl font-bold text-foreground">{formatShekels(totalBuyIns)}</p>
            </div>
            <div className="bg-secondary rounded-2xl p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">סך כל הכספים שנפדו</p>
              <p className="text-2xl font-bold text-foreground">{formatShekels(totalCashouts)}</p>
            </div>
          </div>
          {hasGlobalGap ? (
            <div className="flex items-center gap-2.5 bg-destructive/10 rounded-2xl px-4 py-3">
              <TriangleAlert className="w-4 h-4 text-destructive shrink-0" />
              <p className="text-sm font-bold text-destructive">
                {globalGap > 0
                  ? `עודף גלובלי של ₪${globalGap} — יש יותר כסף בפדיונות מאשר בקניות`
                  : `גירעון גלובלי של ₪${Math.abs(globalGap)} — חסרים כספים בפדיונות`}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 bg-primary/10 rounded-2xl px-4 py-3">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
              <p className="text-sm font-bold text-primary">המאזן הכולל מושלם — כל הכספים מסתדרים</p>
            </div>
          )}
        </div>
        <div className="space-y-3">
          <h2 className="text-base font-bold text-foreground">רשימת משחקים לא תקינים</h2>
          {mismatched.length === 0 ? (
            <div className="panel rounded-3xl p-8 text-center">
              <CircleCheck className="w-10 h-10 text-primary mx-auto mb-3" />
              <p className="font-bold text-primary">כל המשחקים מאוזנים לחלוטין!</p>
              <p className="text-xs text-muted-foreground mt-1">לא נמצאו אי-התאמות כספיות</p>
            </div>
          ) : (
            mismatched.map(({ game, totalBuyinsAmount, totalCashoutsAmount, discrepancy, gameResults }) => {
              const U = gameResults
                .map((result) => ({
                  ...result,
                  player: players.find((player) => player.id === result.player_id),
                }))
                .filter((ee) => ee.player)
                .sort((ee, ue) => (ue.net_profit || 0) - (ee.net_profit || 0));
              return (
                <div key={game.id} className="panel rounded-3xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-destructive/8 border-b border-destructive/20">
                    <TriangleAlert className="w-3.5 h-3.5 text-destructive shrink-0" />
                    <span className="text-xs font-bold text-destructive flex-1">
                      {discrepancy > 0
                        ? `עודף של ₪${discrepancy} — יציאות גדולות מקניות`
                        : `חסרים ₪${Math.abs(discrepancy)} — יציאות קטנות מקניות`}
                    </span>
                    <button
                      onClick={() => openEdit(game)}
                      className="flex items-center gap-1 text-xs font-semibold text-destructive-foreground bg-destructive hover:bg-destructive/90 px-3 py-1.5 rounded-lg active:scale-95 transition-all shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      ערוך משחק זה
                    </button>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="font-bold text-sm text-foreground">{game.location || 'ערב פוקר'}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {game.date ? format(new Date(game.date), 'dd/MM/yyyy') : ''}
                      </p>
                    </div>
                    <div className="text-left text-xs text-muted-foreground space-y-0.5">
                      <p>
                        {'קניות: '}
                        <span className="font-bold text-foreground">{formatShekels(totalBuyinsAmount)}</span>
                      </p>
                      <p>
                        {'יציאות: '}
                        <span className="font-bold text-foreground">
                          {formatShekels(totalCashoutsAmount)}
                        </span>
                      </p>
                    </div>
                  </div>
                  {U.length > 0 && (
                    <div className="border-t border-border divide-y divide-border">
                      {U.map((ee, index) => {
                        const se = ee.net_profit || 0;
                        return (
                          <div key={ee.player_id} className="flex items-center gap-2.5 px-4 py-2 text-sm">
                            <span className="text-xs text-muted-foreground w-4 shrink-0">{index + 1}</span>
                            <PlayerAvatar name={ee.player.name} size="sm" />
                            <span className="flex-1 font-medium text-foreground truncate">
                              {ee.player.name}
                            </span>
                            <span
                              className={`text-xs font-bold tabular-nums ${se > 0 ? 'text-primary' : se < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
                            >
                              {formatSigned(se)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={(isOpen) => {
            setDialogOpen(isOpen);
            isOpen || setEditingGame(null);
          }}
        >
          <DialogContent className="bg-card max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-xl text-right">עריכת משחק</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">תאריך</Label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        date: event.target.value,
                      })
                    }
                    className="bg-muted"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">קניה בסיסית (₪)</Label>
                  <Input
                    type="number"
                    value={form.base_buyin}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        base_buyin: event.target.value,
                      })
                    }
                    className="bg-muted"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">מיקום</Label>
                <Input
                  value={form.location}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      location: event.target.value,
                    })
                  }
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">שחקנים</Label>
                  <button onClick={addRow} className="text-xs text-primary font-medium hover:underline">
                    + הוסף שחקן
                  </button>
                </div>
                <div className="grid grid-cols-12 gap-1 text-xs text-muted-foreground px-1">
                  <span className="col-span-4">שם</span>
                  <span className="col-span-4 text-center">קנה (₪)</span>
                  <span className="col-span-3 text-center">יצא (₪)</span>
                </div>
                {rows.map((row, index) => (
                  <div key={index} className="grid grid-cols-12 gap-1 items-center">
                    <div className="col-span-4">
                      <select
                        value={row.playerId}
                        onChange={(event) => updateRow(index, 'playerId', event.target.value)}
                        className="w-full h-9 rounded-md border border-border bg-muted text-sm px-2"
                      >
                        <option value="">בחר שחקן</option>
                        {players.map((player) => (
                          <option key={player.id} value={player.id}>
                            {player.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      type="number"
                      placeholder="₪"
                      value={row.buyin}
                      onChange={(event) => updateRow(index, 'buyin', event.target.value)}
                      className="col-span-4 bg-muted text-center h-9"
                    />
                    <Input
                      type="number"
                      placeholder="₪"
                      value={row.cashout}
                      onChange={(event) => updateRow(index, 'cashout', event.target.value)}
                      className="col-span-3 bg-muted text-center h-9"
                    />
                    {rows.length > 1 && (
                      <button
                        onClick={() => removeRow(index)}
                        className="col-span-1 text-destructive text-lg font-bold"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 border-t border-border text-sm">
                  <span className="text-muted-foreground">
                    {'סה"כ קניות: '}
                    <span className="font-bold text-foreground">₪{editedBuyIns}</span>
                  </span>
                  <span className={isBalanced ? 'text-primary font-bold' : 'text-destructive font-bold'}>
                    סה"כ יציאות: ₪{editedCashouts}
                    {!isBalanced &&
                      editedCashouts > 0 &&
                      ` (פער ₪${Math.abs(editedBuyIns - editedCashouts)})`}
                  </span>
                </div>
              </div>
              <Button
                onClick={() => updateGame.mutate()}
                disabled={updateGame.isPending || !isBalanced || rows.every((row) => !row.playerId)}
                className="w-full "
              >
                {updateGame.isPending ? 'שומר...' : 'שמור שינויים'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PullToRefresh>
  );
}
