import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Pencil, Plus, Trash2 } from 'lucide-react';

export default function BuyInDialog({ open, onOpenChange, player, gameId, baseBuyin, playerBuyins }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(baseBuyin || 50);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [editingId, setEditingId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const inputRef = useRef(null);
  useEffect(() => {
    open &&
      inputRef.current &&
      setTimeout(() => {
        return inputRef.current?.focus();
      }, 100);
  }, [open]);
  const addBuyIn = useMutation({
    mutationFn: (C) => db.entities.BuyIn.create(C),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['buyins', gameId],
      });
      setAmount(baseBuyin || 100);
    },
  });
  const updateBuyIn = useMutation({
    mutationFn: ({ id, amount: N }) =>
      db.entities.BuyIn.update(id, {
        amount: Number(N),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['buyins', gameId],
      });
      setEditingId(null);
      setEditAmount('');
    },
  });
  const deleteBuyIn = useMutation({
    mutationFn: (C) => db.entities.BuyIn.delete(C),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['buyins', gameId],
      }),
  });
  const handleAdd = () => {
    !amount ||
      amount <= 0 ||
      addBuyIn.mutate({
        game_id: gameId,
        player_id: player.id,
        amount: Number(amount),
        payment_method: paymentMethod,
        rebuy_number: (playerBuyins?.length || 0) + 1,
        timestamp: new Date().toISOString(),
      });
  };
  const sortedBuyIns = [...(playerBuyins || [])].sort(
    (C, N) => new Date(C.timestamp || C.created_date) - new Date(N.timestamp || N.created_date),
  );
  const total = sortedBuyIns.reduce((sum, buyIn) => sum + (buyIn.amount || 0), 0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-lg flex items-center gap-2">
            <PlayerAvatar name={player?.name} size="sm" />
            {player?.name}
            {' — רי-ביי'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-muted space-y-3">
            <p className="text-xs font-medium text-muted-foreground">הוספת קנייה</p>
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                type="number"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && handleAdd()}
                className="bg-card text-lg font-bold text-center flex-1"
                min={1}
              />
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="w-24 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">מזומן</SelectItem>
                  <SelectItem value="bit">Bit</SelectItem>
                  <SelectItem value="paybox">Paybox</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleAdd}
              disabled={addBuyIn.isPending || !amount || amount <= 0}
              className="w-full gap-1"
            >
              <Plus className="w-4 h-4" />
              {addBuyIn.isPending ? 'מוסיף...' : 'הוסף (או לחץ Enter)'}
            </Button>
          </div>
          {sortedBuyIns.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">היסטוריית קניות</p>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {sortedBuyIns.map((buyIn, index) => (
                  <div key={buyIn.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted">
                    <span className="text-xs text-muted-foreground w-4">{index + 1}</span>
                    {editingId === buyIn.id ? (
                      <Input
                        type="number"
                        value={editAmount}
                        onChange={(event) => setEditAmount(event.target.value)}
                        onKeyDown={(event) => {
                          event.key === 'Enter' &&
                            updateBuyIn.mutate({
                              id: buyIn.id,
                              amount: editAmount,
                            });
                          event.key === 'Escape' && (setEditingId(null), setEditAmount(''));
                        }}
                        className="h-7 text-sm bg-card flex-1"
                        autoFocus
                      />
                    ) : (
                      <span className="flex-1 text-sm font-medium">₪{buyIn.amount}</span>
                    )}
                    <span className="text-xs text-muted-foreground capitalize">
                      {buyIn.payment_method === 'cash' ? 'מזומן' : buyIn.payment_method}
                    </span>
                    {editingId === buyIn.id ? (
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-primary text-xs"
                          onClick={() =>
                            updateBuyIn.mutate({
                              id: buyIn.id,
                              amount: editAmount,
                            })
                          }
                        >
                          שמור
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-xs"
                          onClick={() => {
                            setEditingId(null);
                            setEditAmount('');
                          }}
                        >
                          ביטול
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditingId(buyIn.id);
                            setEditAmount(buyIn.amount);
                          }}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded hover:bg-card text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteBuyIn.mutate(buyIn.id)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-border text-sm">
                <span className="text-muted-foreground">סה"כ</span>
                <span className="font-bold text-primary">₪{total}</span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
