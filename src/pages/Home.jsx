import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdmin } from '@/lib/AdminContext';
import { format } from 'date-fns';
import { cloudAvailable } from '@/lib/cloud';
import { db } from '@/lib/db';
import { ChevronLeft, Eye, Lock, LockOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AdminCodeDialog from '@/components/AdminCodeDialog';
import HomeHighlights from '@/components/HomeHighlights';
import homeHero from '@/assets/home-hero.jpg';
import RosterSelect from '@/components/game/RosterSelect';

export default function Home() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { club, isAdmin, lock } = useAdmin();
  const [showNewGame, setShowNewGame] = useState(false);
  const [step, setStep] = useState('config');
  const [showLogin, setShowLogin] = useState(false);
  const [form, setForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    location: '',
    base_buyin: 100,
  });
  const { data: games = [] } = useQuery({
    queryKey: ['games'],
    queryFn: () => db.entities.Game.list('-date', 50),
  });
  const { data: players = [] } = useQuery({
    queryKey: ['players'],
    queryFn: () => db.entities.Player.list('-created_date'),
  });
  const activeGames = games.filter((game) => game.status === 'in_progress');
  const createGame = useMutation({
    mutationFn: async (C) => {
      const N = await db.entities.Game.create({
        date: form.date,
        location: form.location,
        base_buyin: Number(form.base_buyin),
        start_time: format(new Date(), 'HH:mm'),
        status: 'in_progress',
      });
      C &&
        C.length > 0 &&
        (await db.entities.BuyIn.bulkCreate(
          C.map((k, index) => ({
            game_id: N.id,
            player_id: k.player_id,
            amount: k.amount,
            payment_method: 'cash',
            rebuy_number: 1,
            timestamp: new Date(Date.now() + index).toISOString(),
          })),
        ));
      return N;
    },
    onSuccess: (C) => {
      queryClient.invalidateQueries({
        queryKey: ['games'],
      });
      queryClient.invalidateQueries({
        queryKey: ['buyins'],
      });
      setShowNewGame(false);
      setStep('config');
      navigate(`/game/${C.id}`);
    },
  });
  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[34px] font-bold leading-tight tracking-tight">שלום 👋</h1>
          <p className="mt-1 text-muted-foreground">מוכן לערב פוקר?</p>
        </div>
        {club.code ? (
          <Link
            to="/settings"
            className="flex h-11 items-center gap-2 rounded-full bg-accent/10 px-4 text-sm font-semibold text-accent transition active:scale-95"
          >
            {isAdmin ? <LockOpen className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {isAdmin ? 'מנהל השולחן' : 'צפייה'}
          </Link>
        ) : (
          <button
            onClick={isAdmin ? lock : () => setShowLogin(true)}
            className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition active:scale-95 ${isAdmin ? 'border-transparent bg-accent/10 text-accent' : 'border-transparent bg-white/80 text-accent'}`}
          >
            {isAdmin ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {isAdmin ? 'מצב מנהל' : 'כניסת מנהל'}
          </button>
        )}
      </div>

      {activeGames.map((game) => (
        <Link
          key={game.id}
          to={`/game/${game.id}`}
          className="flex items-center gap-4 table-surface rounded-3xl p-5 transition active:scale-[0.98]"
        >
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7CF5D2] opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#7CF5D2]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#7CF5D2]">משחק פעיל עכשיו</p>
            <p className="truncate text-lg font-bold">{game.location || 'ערב פוקר'}</p>
            <p className="text-sm text-white/70">
              {format(new Date(game.date), 'dd/MM/yyyy')} • קניה: ₪{game.base_buyin}
            </p>
          </div>
          <ChevronLeft className="h-5 w-5 shrink-0 text-white/70" />
        </Link>
      ))}

      <section className="table-surface overflow-hidden rounded-[32px] p-2">
        <img
          src={homeHero}
          alt="איש עצוב בתחפושת תרנגול מחזיק שלט"
          className="aspect-[16/10] w-full rounded-[24px] object-cover"
        />
        <div className="p-2 pt-3">
          {isAdmin ? (
            <Button
              onClick={() => setShowNewGame(true)}
              size="lg"
              className="h-14 w-full bg-white text-lg text-[#0b1027] hover:bg-white/90"
            >
              <Plus />
              פתח משחק חדש
            </Button>
          ) : (
            <p className="py-2 text-center text-sm text-white/75">
              {club.code
                ? 'העדכונים של מנהל השולחן מופיעים כאן מיד.'
                : 'מצב צפייה בלבד. התחבר כמנהל כדי לפתוח משחק.'}
            </p>
          )}
        </div>
      </section>

      {cloudAvailable && !club.code && !isAdmin && players.length === 0 && (
        <Link to="/settings" className="flex items-center gap-3 panel rounded-3xl p-4 active:opacity-60">
          <div className="flex-1">
            <p className="font-bold">קיבלת קוד ממנהל השולחן?</p>
            <p className="text-sm text-muted-foreground">הצטרף וראה את המשחקים והטבלאות בזמן אמת.</p>
          </div>
          <ChevronLeft className="h-5 w-5 text-accent" />
        </Link>
      )}

      {isAdmin && players.length === 0 && (
        <Link to="/players" className="flex items-center gap-3 panel rounded-3xl p-4 active:opacity-60">
          <div className="flex-1">
            <p className="font-bold">מתחילים מהשחקנים</p>
            <p className="text-sm text-muted-foreground">הוסף את החברים לשולחן, ואז פתח משחק ראשון.</p>
          </div>
          <ChevronLeft className="h-5 w-5 text-accent" />
        </Link>
      )}

      <HomeHighlights games={games} players={players} />

      <AdminCodeDialog open={showLogin} onOpenChange={setShowLogin} />
      <Dialog
        open={showNewGame && step === 'config'}
        onOpenChange={(isOpen) => {
          isOpen || (setShowNewGame(false), setStep('config'));
        }}
      >
        <DialogContent className="bg-card max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl text-right">משחק חדש</DialogTitle>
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
            <Button
              onClick={() => setStep('roster')}
              disabled={!form.base_buyin || Number(form.base_buyin) <= 0}
              className="w-full h-12"
            >
              הבא — בחר שחקנים
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={showNewGame && step === 'roster'}
        onOpenChange={(isOpen) => {
          isOpen || (setShowNewGame(false), setStep('config'));
        }}
      >
        <DialogContent className="bg-card max-w-md" dir="rtl">
          <RosterSelect
            players={players}
            form={form}
            onCancel={() => setStep('config')}
            onLaunch={(C) => createGame.mutate(C)}
            isLaunching={createGame.isPending}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
