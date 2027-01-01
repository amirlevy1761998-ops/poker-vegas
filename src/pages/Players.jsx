import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdmin } from '@/lib/AdminContext';
import { db } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Pencil, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import PlayerAvatar from '@/components/PlayerAvatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function Players() {
  const queryClient = useQueryClient();
  const { isAdmin } = useAdmin();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
  });
  const { data: players = [] } = useQuery({
    queryKey: ['players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const savePlayer = useMutation({
    mutationFn: () =>
      editingPlayer
        ? db.entities.Player.update(editingPlayer.id, {
            name: form.name,
            phone: form.phone,
          })
        : db.entities.Player.create({
            name: form.name,
            phone: form.phone,
            status: 'active',
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['players'],
      });
      setDialogOpen(false);
      setEditingPlayer(null);
      setForm({
        name: '',
        phone: '',
      });
    },
  });
  const deletePlayer = useMutation({
    mutationFn: (b) => {
      if (!isAdmin) throw new Error('אין הרשאה למחוק שחקנים');
      return db.entities.Player.delete(b);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['players'],
      }),
  });
  const openCreate = () => {
    setEditingPlayer(null);
    setForm({
      name: '',
      phone: '',
    });
    setDialogOpen(true);
  };
  const openEdit = (b) => {
    setEditingPlayer(b);
    setForm({
      name: b.name,
      phone: b.phone || '',
    });
    setDialogOpen(true);
  };
  const filteredPlayers = players.filter((player) => {
    return player.name?.toLowerCase().includes(search.toLowerCase()) || (player.phone || '').includes(search);
  });
  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[34px] font-bold leading-tight tracking-tight">שחקנים</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {players.length}
            {' שחקנים רשומים'}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate} className="gap-2">
            <Plus className="w-4 h-4" />
            הוסף
          </Button>
        )}
      </div>
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="חפש שחקן..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="pr-9 bg-card"
        />
      </div>
      <div className="space-y-2">
        {filteredPlayers.map((player) => (
          <div key={player.id} className="flex items-center gap-3 p-3 panel rounded-3xl">
            <Link to={`/player/${player.id}`} className="flex items-center gap-3 flex-1 min-w-0">
              <PlayerAvatar name={player.name} size="md" />
              <div className="min-w-0">
                <p className="truncate font-medium">{player.name}</p>
                {player.phone && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {player.phone}
                  </p>
                )}
              </div>
            </Link>
            {isAdmin && (
              <div className="flex shrink-0">
                <button
                  onClick={() => openEdit(player)}
                  aria-label={`עריכת ${player.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-accent active:bg-accent/10"
                >
                  <Pencil className="h-[18px] w-[18px]" />
                </button>
                <button
                  onClick={() => window.confirm(`למחוק את ${player.name}?`) && deletePlayer.mutate(player.id)}
                  aria-label={`מחיקת ${player.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-destructive active:bg-destructive/10"
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </button>
              </div>
            )}
            <Link to={`/player/${player.id}`}>
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </Link>
          </div>
        ))}
        {filteredPlayers.length === 0 && (
          <div className="panel rounded-3xl p-10 text-center text-muted-foreground text-sm">אין שחקנים</div>
        )}
      </div>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg text-right">
              {editingPlayer ? 'עריכת שחקן' : 'שחקן חדש'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">שם *</Label>
              <Input
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="שם השחקן"
                className="bg-muted"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">טלפון (אופציונלי)</Label>
              <Input
                value={form.phone}
                onChange={(event) =>
                  setForm({
                    ...form,
                    phone: event.target.value,
                  })
                }
                placeholder="050-0000000"
                className="bg-muted"
              />
            </div>
            <Button
              onClick={() => savePlayer.mutate()}
              disabled={savePlayer.isPending || !form.name}
              className="w-full "
            >
              {savePlayer.isPending ? 'שומר...' : editingPlayer ? 'שמור שינויים' : 'הוסף שחקן'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
