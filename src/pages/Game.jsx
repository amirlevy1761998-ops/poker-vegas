import { formatShekels, formatSigned } from '@/lib/money';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdmin } from '@/lib/AdminContext';
import { db } from '@/lib/db';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Plus, TriangleAlert, Users } from 'lucide-react';
import TableRing from '@/components/game/TableRing';
import PlayerAvatar from '@/components/PlayerAvatar';
import BuyInDialog from '@/components/game/BuyInDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DebtSettlement from '@/components/game/DebtSettlement';

export default function Game() {
  const { id: gameId } = useParams();
  const queryClient = useQueryClient();
  const { isAdmin } = useAdmin();
  const [rebuyPlayer, setRebuyPlayer] = useState(null);
  const [cashoutPlayer, setCashoutPlayer] = useState(null);
  const [cashoutAmount, setCashoutAmount] = useState('');
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [newPlayerId, setNewPlayerId] = useState('');
  const [newPlayerAmount, setNewPlayerAmount] = useState('');
  const [showSettlement, setShowSettlement] = useState(false);
  const { data: game } = useQuery({
    queryKey: ['game', gameId],
    queryFn: () =>
      db.entities.Game.filter({
        id: gameId,
      }),
    select: (L) => L[0],
  });
  const { data: buyIns = [] } = useQuery({
    queryKey: ['buyins', gameId],
    queryFn: () =>
      db.entities.BuyIn.filter({
        game_id: gameId,
      }),
  });
  const { data: results = [] } = useQuery({
    queryKey: ['results', gameId],
    queryFn: () =>
      db.entities.GameResult.filter({
        game_id: gameId,
      }),
  });
  const { data: players = [] } = useQuery({
    queryKey: ['players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const playerIds = [...new Set(buyIns.map((buyIn) => buyIn.player_id))];
  const gamePlayers = playerIds.map((L) => players.find((player) => player.id === L)).filter(Boolean);
  const addPlayer = useMutation({
    mutationFn: async () => {
      const L = Number(newPlayerAmount) || game?.base_buyin || 100;
      return db.entities.BuyIn.create({
        game_id: gameId,
        player_id: newPlayerId,
        amount: L,
        payment_method: 'cash',
        rebuy_number: 1,
        timestamp: new Date().toISOString(),
      });
    },
    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: ['buyins', gameId],
      });
      const L = queryClient.getQueryData(['buyins', gameId]) || [];
      const G = Number(newPlayerAmount) || game?.base_buyin || 100;
      const q = {
        id: `opt-${Date.now()}`,
        game_id: gameId,
        player_id: newPlayerId,
        amount: G,
        payment_method: 'cash',
        rebuy_number: 1,
        timestamp: new Date().toISOString(),
      };
      queryClient.setQueryData(['buyins', gameId], [...L, q]);
      setShowAddPlayer(false);
      setNewPlayerId('');
      setNewPlayerAmount('');
      return {
        prev: L,
      };
    },
    onError: (L, G, q) => {
      q?.prev && queryClient.setQueryData(['buyins', gameId], q.prev);
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: ['buyins', gameId],
      }),
  });
  const cashOut = useMutation({
    mutationFn: async ({ player, amount }) => {
      const q = buyIns
        .filter((buyIn) => buyIn.player_id === player.id)
        .reduce((sum, buyIn) => sum + (buyIn.amount || 0), 0);
      const F = results.find((result) => result.player_id === player.id);
      return F
        ? db.entities.GameResult.update(F.id, {
            cashout_amount: Number(amount),
            total_buyin: q,
            net_profit: Number(amount) - q,
          })
        : db.entities.GameResult.create({
            game_id: gameId,
            player_id: player.id,
            cashout_amount: Number(amount),
            total_buyin: q,
            net_profit: Number(amount) - q,
          });
    },
    onSuccess: () => {
      setCashoutPlayer(null);
      setCashoutAmount('');
      queryClient.invalidateQueries({
        queryKey: ['results', gameId],
      });
    },
  });
  const finishGame = useMutation({
    mutationFn: () =>
      db.entities.Game.update(gameId, {
        status: 'finished',
        end_time: format(new Date(), 'HH:mm'),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['games'],
      });
      queryClient.invalidateQueries({
        queryKey: ['game', gameId],
      });
      setShowSettlement(true);
    },
  });
  const pot = buyIns.reduce((sum, buyIn) => sum + (buyIn.amount || 0), 0);
  const totalCashout = results.reduce((sum, result) => sum + (result.cashout_amount || 0), 0);
  const discrepancy =
    game?.status === 'finished' && results.length > 0 ? Math.round((totalCashout - pot) * 100) / 100 : 0;
  const isMismatched = Math.abs(discrepancy) >= 1;
  const availablePlayers = players.filter((player) => !playerIds.includes(player.id));
  return (
    <div dir="rtl">
      <div className="mb-6">
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">{game?.location || 'ערב פוקר'}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {game?.date ? format(new Date(game.date), 'dd/MM/yyyy') : ''} • קנייה בסיסית ₪{game?.base_buyin}
        </p>
        <div className="table-surface mt-4 rounded-[32px] p-5 text-center">
          <TableRing pot={pot} seats={gamePlayers.length} out={results.length} />
          {isAdmin && game?.status === 'in_progress' && (
            <Button
              onClick={() => finishGame.mutate()}
              disabled={finishGame.isPending || results.length !== gamePlayers.length}
              className="mt-5 h-12 w-full bg-white text-base text-[#0b1027] hover:bg-white/90 disabled:bg-white/15 disabled:text-white disabled:opacity-100"
            >
              {finishGame.isPending
                ? 'סוגר...'
                : `סיים${results.length < gamePlayers.length ? ` (${gamePlayers.length - results.length})` : ''}`}
            </Button>
          )}
          {game?.status === 'finished' && (
            <Button
              onClick={() => setShowSettlement(true)}
              className="mt-5 h-12 w-full bg-white text-base text-[#0b1027] hover:bg-white/90"
            >
              סילוק חובות 💸
            </Button>
          )}
        </div>
      </div>
      {isMismatched && (
        <div className="flex items-start gap-3 p-4 rounded-3xl bg-destructive/10 text-destructive mb-4">
          <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-bold">שגיאה במאזן הכספים</p>
            <p className="text-xs mt-0.5 opacity-80">
              {discrepancy > 0
                ? `עודף של ₪${discrepancy} בקופה — סכום היציאות גבוה מסכום הקניות`
                : `חסרים ₪${Math.abs(discrepancy)} בקופה — סכום היציאות נמוך מסכום הקניות`}
            </p>
          </div>
        </div>
      )}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm flex items-center gap-2 text-muted-foreground">
            <Users className="w-4 h-4" />
            {gamePlayers.length}
            {' שחקנים'}
          </h2>
          {isAdmin && (
            <button
              onClick={() => setShowAddPlayer(true)}
              className="flex items-center gap-1.5 h-11 text-sm text-accent font-semibold px-2 rounded-xl active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              {' הוסף שחקן'}
            </button>
          )}
        </div>
        {gamePlayers.map((player) => {
          const G = buyIns.filter((buyIn) => buyIn.player_id === player.id);
          const q = G.reduce((sum, V) => sum + (V.amount || 0), 0);
          const F = results.find((result) => result.player_id === player.id);
          return (
            <div key={player.id} className={`flex items-center gap-3 p-3.5 panel rounded-3xl`}>
              <PlayerAvatar name={player.name} size="md" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-base text-foreground">{player.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {'קניות: '}
                  <span className="font-medium text-foreground">₪{q}</span>
                  <span className="opacity-60">
                    {' ('}
                    {G.length}×)
                  </span>
                </p>
              </div>
              {F ? (
                <div className="text-left">
                  <p
                    className={`text-sm font-bold ${F.net_profit >= 0 ? 'text-primary' : 'text-destructive'}`}
                  >
                    {formatSigned(F.net_profit)}
                  </p>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        setCashoutPlayer(player);
                        setCashoutAmount(F.cashout_amount);
                      }}
                      className="mr-auto flex h-9 items-center text-sm text-muted-foreground underline"
                    >
                      עדכן
                    </button>
                  )}
                </div>
              ) : isAdmin ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRebuyPlayer(player)}
                    className="px-3.5"
                  >
                    רי-ביי
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setCashoutPlayer(player);
                      setCashoutAmount('');
                    }}
                    className="px-3.5"
                  >
                    יציאה
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">טרם יצא</span>
              )}
            </div>
          );
        })}
      </div>
      {rebuyPlayer && (
        <BuyInDialog
          open={!!rebuyPlayer}
          onOpenChange={(isOpen) => !isOpen && setRebuyPlayer(null)}
          player={rebuyPlayer}
          gameId={gameId}
          baseBuyin={game?.base_buyin}
          playerBuyins={buyIns.filter((buyIn) => buyIn.player_id === rebuyPlayer.id)}
        />
      )}
      <Dialog open={!!cashoutPlayer} onOpenChange={(isOpen) => !isOpen && setCashoutPlayer(null)}>
        <DialogContent className="bg-card max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg text-right">
              {'יציאה — '}
              {cashoutPlayer?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">סכום יציאה (₪)</Label>
              <Input
                type="number"
                value={cashoutAmount}
                onChange={(event) => setCashoutAmount(event.target.value)}
                placeholder="כמה כסף יש בידיים?"
                className="bg-muted text-lg text-center font-bold"
                autoFocus
              />
            </div>
            <Button
              onClick={() =>
                cashOut.mutate({
                  player: cashoutPlayer,
                  amount: cashoutAmount,
                })
              }
              disabled={cashOut.isPending || !cashoutAmount}
              className="w-full "
            >
              {cashOut.isPending ? 'שומר...' : 'אשר יציאה'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={showAddPlayer}
        onOpenChange={(isOpen) => {
          setShowAddPlayer(isOpen);
          isOpen || (setNewPlayerId(''), setNewPlayerAmount(''));
        }}
      >
        <DialogContent className="bg-card max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg text-right">הוסף שחקן למשחק</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">שחקן</Label>
              <Select value={newPlayerId} onValueChange={setNewPlayerId}>
                <SelectTrigger className="bg-muted">
                  <SelectValue placeholder="בחר שחקן" />
                </SelectTrigger>
                <SelectContent>
                  {availablePlayers.map((player) => (
                    <SelectItem key={player.id} value={player.id}>
                      {player.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">סכום קנייה ראשונית (₪)</Label>
              <Input
                type="number"
                value={newPlayerAmount}
                onChange={(event) => setNewPlayerAmount(event.target.value)}
                placeholder={`ברירת מחדל: ₪${game?.base_buyin || 100}`}
                className="bg-muted text-center font-bold text-lg"
                min={1}
              />
            </div>
            <Button
              onClick={() => addPlayer.mutate()}
              disabled={addPlayer.isPending || !newPlayerId}
              className="w-full rounded-xl"
            >
              {addPlayer.isPending ? 'מוסיף...' : 'הוסף שחקן'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={showSettlement} onOpenChange={setShowSettlement}>
        <DialogContent className="bg-card max-w-sm max-h-[80vh] overflow-y-auto z-[200]" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl text-right">סילוק חובות 💸</DialogTitle>
          </DialogHeader>
          <DebtSettlement results={results} players={players} />
          <div className="pb-4 pt-2">
            <Button variant="outline" className="w-full" onClick={() => setShowSettlement(false)}>
              חזרה לתפריט הראשי
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
