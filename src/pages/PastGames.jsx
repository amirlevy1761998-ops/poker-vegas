import { formatShekels, formatSigned } from '@/lib/money';
import { useCallback, useState } from 'react';
import { format } from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdmin } from '@/lib/AdminContext';
import { db } from '@/lib/db';
import PullToRefresh from '@/components/PullToRefresh';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  Gamepad2,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const emptyForm = () => ({
  date: format(new Date(), 'yyyy-MM-dd'),
  location: '',
  base_buyin: 100,
});

export default function PastGames() {
  const queryClient = useQueryClient();
  const { isAdmin } = useAdmin();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGame, setEditingGame] = useState(null);
  const [gameToDelete, setGameToDelete] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [rows, setRows] = useState([
    {
      playerId: '',
      buyin: '',
      cashout: '',
    },
  ]);
  const { data: games = [], refetch: refetchGames } = useQuery({
    queryKey: ['past-games', 'games'],
    queryFn: () => db.entities.Game.list('-date'),
  });
  const { data: players = [], refetch: refetchPlayers } = useQuery({
    queryKey: ['past-games', 'players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const { data: results = [], refetch: refetchResults } = useQuery({
    queryKey: ['past-games', 'results'],
    queryFn: () => db.entities.GameResult.list('-created_date'),
  });
  const { data: buyIns = [], refetch: refetchBuyIns } = useQuery({
    queryKey: ['past-games', 'buyins'],
    queryFn: () => db.entities.BuyIn.list('-created_date'),
  });
  const refreshAll = useCallback(async () => {
    await Promise.all([refetchGames(), refetchPlayers(), refetchResults(), refetchBuyIns()]);
  }, [refetchGames, refetchPlayers, refetchResults, refetchBuyIns]);
  const finishedGames = games.filter((game) => game.status === 'finished');
  const filteredGames = finishedGames.filter(
    (game) =>
      (game.location || '').toLowerCase().includes(search.toLowerCase()) ||
      format(new Date(game.date), 'dd/MM/yyyy').includes(search),
  );
  const createGame = useMutation({
    mutationFn: async () => {
      const I = await db.entities.Game.create({
        date: form.date,
        location: form.location,
        base_buyin: Number(form.base_buyin),
        status: 'finished',
        start_time: '20:00',
        end_time: '00:00',
      });
      const U = rows.filter((row) => row.playerId && row.buyin && row.cashout);
      await db.entities.BuyIn.bulkCreate(
        U.map((ee) => ({
          game_id: I.id,
          player_id: ee.playerId,
          amount: Number(ee.buyin),
          payment_method: 'cash',
          rebuy_number: 1,
          timestamp: new Date(form.date).toISOString(),
        })),
      );
      await db.entities.GameResult.bulkCreate(
        U.map((ee) => ({
          game_id: I.id,
          player_id: ee.playerId,
          cashout_amount: Number(ee.cashout),
          total_buyin: Number(ee.buyin),
          net_profit: Number(ee.cashout) - Number(ee.buyin),
        })),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['past-games'],
      });
      setDialogOpen(false);
      setForm(emptyForm());
      setRows([
        {
          playerId: '',
          buyin: '',
          cashout: '',
        },
      ]);
    },
  });
  const openEdit = async (I) => {
    const [U, ee] = await Promise.all([
      db.entities.BuyIn.filter({
        game_id: I.id,
      }),
      db.entities.GameResult.filter({
        game_id: I.id,
      }),
    ]);
    const se = [...new Set(U.map((ge) => ge.player_id))].map((ge) => {
      const ae = U.filter((ie) => ie.player_id === ge);
      const ce = ee.find((ie) => ie.player_id === ge);
      return {
        playerId: ge,
        buyin: String(ae.reduce((sum, me) => sum + (me.amount || 0), 0)),
        cashout: ce ? String(ce.cashout_amount) : '',
      };
    });
    setForm({
      date: I.date,
      location: I.location || '',
      base_buyin: I.base_buyin,
    });
    setRows(
      se.length
        ? se
        : [
            {
              playerId: '',
              buyin: '',
              cashout: '',
            },
          ],
    );
    setEditingGame(I);
    setDialogOpen(true);
  };
  const updateGame = useMutation({
    mutationFn: async () => {
      await db.entities.Game.update(editingGame.id, {
        date: form.date,
        location: form.location,
        base_buyin: Number(form.base_buyin),
      });
      const I = rows.filter((row) => row.playerId && row.buyin && row.cashout);
      const [U, ee] = await Promise.all([
        db.entities.BuyIn.filter({
          game_id: editingGame.id,
        }),
        db.entities.GameResult.filter({
          game_id: editingGame.id,
        }),
      ]);
      await Promise.all([
        ...U.map((se) => db.entities.BuyIn.delete(se.id)),
        ...ee.map((se) => db.entities.GameResult.delete(se.id)),
      ]);
      const ue = new Date(form.date).toISOString();
      await db.entities.BuyIn.bulkCreate(
        I.map((se) => ({
          game_id: editingGame.id,
          player_id: se.playerId,
          amount: Number(se.buyin),
          payment_method: 'cash',
          rebuy_number: 1,
          timestamp: ue,
        })),
      );
      await db.entities.GameResult.bulkCreate(
        I.map((se) => ({
          game_id: editingGame.id,
          player_id: se.playerId,
          cashout_amount: Number(se.cashout),
          total_buyin: Number(se.buyin),
          net_profit: Number(se.cashout) - Number(se.buyin),
        })),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['past-games'],
      });
      setDialogOpen(false);
      setEditingGame(null);
      setForm(emptyForm());
      setRows([
        {
          playerId: '',
          buyin: '',
          cashout: '',
        },
      ]);
    },
  });
  const deleteGame = useMutation({
    mutationFn: async (I) => {
      const [U, ee] = await Promise.all([
        db.entities.BuyIn.filter({
          game_id: I.id,
        }),
        db.entities.GameResult.filter({
          game_id: I.id,
        }),
      ]);
      await Promise.all([
        ...U.map((ue) => db.entities.BuyIn.delete(ue.id)),
        ...ee.map((ue) => db.entities.GameResult.delete(ue.id)),
      ]);
      await db.entities.Game.delete(I.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['past-games'],
      });
      setGameToDelete(null);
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
  const removeRow = (I) => setRows(rows.filter((row, index) => index !== I));
  const updateRow = (I, U, ee) => {
    const ue = [...rows];
    ue[I] = {
      ...ue[I],
      [U]: ee,
    };
    setRows(ue);
  };
  const totalBuyIn = rows.reduce((sum, row) => sum + (Number(row.buyin) || 0), 0);
  const totalCashout = rows.reduce((sum, row) => sum + (Number(row.cashout) || 0), 0);
  const isBalanced = Math.abs(totalBuyIn - totalCashout) < 0.01;
  const handleSave = () => (editingGame ? updateGame.mutate() : createGame.mutate());
  const isSaving = createGame.isPending || updateGame.isPending;
  return (
    <PullToRefresh onRefresh={refreshAll}>
      <div className="space-y-6" dir="rtl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-[34px] font-bold leading-tight tracking-tight text-foreground">משחקי עבר</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {finishedGames.length}
              {' ערבים שהתרחשו'}
            </p>
          </div>
          {isAdmin && (
            <Button
              onClick={() => {
                setEditingGame(null);
                setForm(emptyForm());
                setRows([
                  {
                    playerId: '',
                    buyin: '',
                    cashout: '',
                  },
                ]);
                setDialogOpen(true);
              }}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              הזן משחק ידנית
            </Button>
          )}
        </div>
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="חפש לפי מיקום או תאריך..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pr-9 bg-card rounded-xl focus:border-primary/40 transition-all"
          />
        </div>
        <div className="space-y-3">
          {filteredGames.length === 0 ? (
            <div className="panel rounded-3xl p-12 text-center">
              <Gamepad2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">אין משחקים עדיין</p>
            </div>
          ) : (
            filteredGames.map((game) => {
              const U = buyIns.filter((buyIn) => buyIn.game_id === game.id);
              const ee = U.reduce((sum, te) => sum + (te.amount || 0), 0);
              const ue = results.filter((result) => result.game_id === game.id);
              const se = ue.reduce((sum, te) => sum + (te.cashout_amount || 0), 0);
              const ge = ue.reduce((sum, te) => sum + (te.total_buyin || 0), 0);
              const ae = Math.round((se - ge) * 100) / 100;
              const ce = ue.length > 0 && Math.abs(ae) >= 1;
              const ie = ue
                .map((fe) => ({
                  ...fe,
                  player: players.find((player) => player.id === fe.player_id),
                }))
                .filter((fe) => fe.player)
                .sort((fe, te) => (te.net_profit || 0) - (fe.net_profit || 0));
              const me = ie.length || [...new Set(U.map((fe) => fe.player_id))].length;
              return (
                <div
                  key={game.id}
                  className={`panel rounded-3xl overflow-hidden ${ce ? 'ring-1 ring-destructive/40' : ''}`}
                >
                  {ce && (
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-destructive/8 border-b border-destructive/20 text-destructive text-xs font-semibold">
                      <TriangleAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        שגיאה במאזן — {ae > 0 ? `עודף של ₪${ae} בקופה` : `חסרים ₪${Math.abs(ae)} בקופה`}
                      </span>
                    </div>
                  )}
                  <Link
                    to={`/game/${game.id}`}
                    className="flex items-center gap-3 p-4 active:bg-muted/50 transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${ce ? 'bg-destructive/10' : 'bg-primary/8'}`}
                    >
                      {ce ? (
                        <TriangleAlert className="w-4 h-4 text-destructive" />
                      ) : (
                        <Gamepad2 className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-foreground">{game.location || 'ערב פוקר'}</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(game.date), 'dd/MM/yyyy')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {me}
                          {' שחקנים'}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-left">
                      <p className="text-sm font-bold text-primary">{formatShekels(ee)}</p>
                      <p className="text-xs text-muted-foreground text-left">סה"כ</p>
                    </div>
                  </Link>
                  {ie.length > 0 && (
                    <div className="border-t border-border divide-y divide-border">
                      {ie.map((fe, index) => {
                        const Ee = fe.net_profit || 0;
                        const Pe = index === 0 && Ee > 0;
                        const et = index === ie.length - 1 && Ee < 0;
                        return (
                          <div
                            key={fe.player_id}
                            className={`flex items-center gap-2.5 px-4 py-2.5 text-sm ${Pe ? 'bg-primary/4' : et ? 'bg-destructive/4' : ''}`}
                          >
                            <span className="text-xs text-muted-foreground w-4 shrink-0 font-medium">
                              {index + 1}
                            </span>
                            <PlayerAvatar name={fe.player.name} size="sm" />
                            <span className="flex-1 font-medium truncate text-foreground">
                              {fe.player.name}
                            </span>
                            <span
                              className={`font-bold text-xs tabular-nums ${Ee > 0 ? 'text-primary' : Ee < 0 ? 'text-destructive' : 'text-muted-foreground'}`}
                            >
                              {formatSigned(Ee)}
                            </span>
                            {Ee > 0 ? (
                              <TrendingUp className="w-3.5 h-3.5 text-primary shrink-0" />
                            ) : Ee < 0 ? (
                              <TrendingDown className="w-3.5 h-3.5 text-destructive shrink-0" />
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {isAdmin && (
                    <div className="flex items-center gap-1 px-3 py-2.5 border-t border-border justify-end bg-muted/40">
                      <button
                        onClick={() => openEdit(game)}
                        className="p-2 rounded-xl hover:bg-primary/8 text-muted-foreground hover:text-primary transition-all active:scale-95"
                        title="עריכה"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setGameToDelete(game)}
                        className="p-2 rounded-xl hover:bg-destructive/8 text-muted-foreground hover:text-destructive transition-all active:scale-95"
                        title="מחק"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
              <DialogTitle className="text-xl text-right">
                {editingGame ? 'עריכת משחק' : 'הזנת משחק עבר'}
              </DialogTitle>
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
                <Label className="text-xs">מיקום (אופציונלי)</Label>
                <Input
                  placeholder="למשל: בית של אמיר"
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
                    <span className="font-bold text-foreground">₪{totalBuyIn}</span>
                  </span>
                  <span className={isBalanced ? 'text-primary font-bold' : 'text-destructive font-bold'}>
                    סה"כ יציאות: ₪{totalCashout}
                    {!isBalanced && totalCashout > 0 && ` (פער ₪${Math.abs(totalBuyIn - totalCashout)})`}
                  </span>
                </div>
              </div>
              <Button
                onClick={handleSave}
                disabled={isSaving || !isBalanced || rows.every((row) => !row.playerId)}
                className="w-full "
              >
                {isSaving ? 'שומר...' : editingGame ? 'שמור שינויים' : 'שמור משחק'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        <Dialog open={!!gameToDelete} onOpenChange={(isOpen) => !isOpen && setGameToDelete(null)}>
          <DialogContent className="bg-card max-w-sm" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-lg text-right">מחיקת משחק</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {'האם אתה בטוח שברצונך למחוק את '}
              <span className="font-semibold text-foreground">{gameToDelete?.location || 'ערב פוקר'}</span>?
              <br />
              פעולה זו תמחק את כל הנתונים הפיננסיים הקשורים למשחק זה.
            </p>
            <div className="flex gap-3 mt-2">
              <Button variant="outline" className="flex-1" onClick={() => setGameToDelete(null)}>
                ביטול
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={deleteGame.isPending}
                onClick={() => deleteGame.mutate(gameToDelete)}
              >
                {deleteGame.isPending ? 'מוחק...' : 'מחק'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PullToRefresh>
  );
}
