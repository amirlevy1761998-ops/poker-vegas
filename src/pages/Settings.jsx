import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Info, Lock, Shield, ShieldOff, Trash2, Upload } from 'lucide-react';
import AdminCodeDialog from '@/components/AdminCodeDialog';
import ClubSection from '@/components/ClubSection';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAdmin } from '@/lib/AdminContext';
import { shareBackup } from '@/lib/backup';
import { convertBase44Files, ImportError } from '@/lib/base44Import';
import { cloudAvailable } from '@/lib/cloud';
import { clearData, importData, parseBackup } from '@/lib/db';

function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, busyLabel, busy, onConfirm }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-lg text-right text-destructive">{title}</DialogTitle>
          <DialogDescription className="text-right text-sm text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={busy}>
            ביטול
          </Button>
          <Button variant="destructive" className="flex-1" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Settings() {
  const queryClient = useQueryClient();
  const { club, isAdmin, lock, reset } = useAdmin();
  const fileInput = useRef(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [pendingBackup, setPendingBackup] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const handleBackup = async () => {
    setMessage('');
    try {
      await shareBackup();
    } catch (error) {
      // Closing the share sheet also rejects; that is not a failure.
      if (!/cancel/i.test(error?.message || '')) setMessage('הגיבוי לא נוצר. נסה שוב.');
    }
  };
  const handleFiles = async (event) => {
    const files = [...event.target.files];
    event.target.value = '';
    if (!files.length) return;
    setMessage('');
    try {
      const texts = await Promise.all(files.map((file) => file.text()));
      const isBackup = files.length === 1 && /\.json$/i.test(files[0].name);
      setPendingBackup(isBackup ? parseBackup(texts[0]) : convertBase44Files(texts));
    } catch (error) {
      setMessage(
        error instanceof ImportError ? error.message : 'הקובץ הזה אינו גיבוי תקין של Poker Vegas PT.',
      );
    }
  };
  const handleRestore = async () => {
    setBusy(true);
    try {
      await importData(pendingBackup);
      queryClient.clear();
      setMessage('הנתונים יובאו.');
    } catch {
      setMessage(
        club.code
          ? 'הייבוא לא הושלם. בדוק את החיבור לאינטרנט וייבא שוב את אותם קבצים.'
          : 'הייבוא נכשל. הנתונים הקודמים נשמרו.',
      );
    }
    setPendingBackup(null);
    setBusy(false);
  };
  const handleDelete = async () => {
    setBusy(true);
    try {
      await clearData();
      await reset();
      queryClient.clear();
      setMessage('כל הנתונים נמחקו.');
    } catch {
      setMessage('המחיקה נכשלה. נסה שוב.');
    }
    setShowDelete(false);
    setBusy(false);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">הגדרות</h1>
        <p className="text-muted-foreground text-sm mt-1">ניהול נתונים והעדפות</p>
      </div>
      <div className="panel rounded-3xl p-4 space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-3">
          <Info className="w-4 h-4" />
          <span className="font-medium">אודות האפליקציה</span>
        </div>
        <p className="text-sm font-bold text-foreground">🃏 Poker Vegas PT</p>
        <p className="text-xs text-muted-foreground">ניהול משחקי פוקר ביתיים</p>
        <p className="text-xs text-muted-foreground">גרסה 1.0.0</p>
      </div>
      {cloudAvailable && <ClubSection />}
      {!club.code && (
        <div className="panel rounded-3xl divide-y divide-border">
          {isAdmin ? (
            <button
              onClick={lock}
              className="w-full flex items-center gap-3 p-4 text-right hover:bg-muted transition-colors rounded-xl"
            >
              <div className="w-11 h-11 flex items-center justify-center rounded-full bg-primary/10">
                <ShieldOff className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-primary">מצב מנהל פעיל 🟢</p>
                <p className="text-xs text-muted-foreground">לחץ לנעילה חזרה למצב צפייה</p>
              </div>
            </button>
          ) : (
            <button
              onClick={() => setShowLogin(true)}
              className="w-full flex items-center gap-3 p-4 text-right hover:bg-muted transition-colors rounded-xl"
            >
              <div className="w-11 h-11 flex items-center justify-center rounded-full bg-muted">
                <Shield className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">כניסה כמנהל</p>
                <p className="text-xs text-muted-foreground">הזן PIN לפתיחת הרשאות עריכה</p>
              </div>
              <Lock className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      )}
      <AdminCodeDialog open={showLogin} onOpenChange={setShowLogin} />
      <div className="panel rounded-3xl divide-y divide-border">
        <button
          onClick={handleBackup}
          className="w-full flex items-center gap-3 p-4 text-right hover:bg-muted transition-colors rounded-t-xl"
        >
          <div className="w-11 h-11 flex items-center justify-center rounded-full bg-muted">
            <Upload className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">גיבוי נתונים</p>
            <p className="text-xs text-muted-foreground">שמור או שתף קובץ עם כל השחקנים והמשחקים</p>
          </div>
        </button>
        {isAdmin && (
          <button
            onClick={() => fileInput.current.click()}
            className="w-full flex items-center gap-3 p-4 text-right hover:bg-muted transition-colors"
          >
            <div className="w-11 h-11 flex items-center justify-center rounded-full bg-muted">
              <Download className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">ייבוא נתונים</p>
              <p className="text-xs text-muted-foreground">מקובץ גיבוי, או מארבעת קובצי ה-CSV של Base44</p>
            </div>
          </button>
        )}
        {!club.code && (
          <button
            onClick={() => setShowDelete(true)}
            className="w-full flex items-center gap-3 p-4 text-right hover:bg-destructive/5 transition-colors rounded-b-xl"
          >
            <div className="w-11 h-11 flex items-center justify-center rounded-full bg-destructive/10">
              <Trash2 className="w-5 h-5 text-destructive" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-destructive">מחיקת כל הנתונים</p>
              <p className="text-xs text-muted-foreground">מחק שחקנים, משחקים וקוד מנהל מהמכשיר</p>
            </div>
          </button>
        )}
      </div>
      <input
        ref={fileInput}
        type="file"
        multiple
        accept=".json,.csv,application/json,text/csv"
        className="hidden"
        aria-label="קובץ גיבוי"
        onChange={handleFiles}
      />
      {message && (
        <p role="status" className="text-sm text-center text-muted-foreground">
          {message}
        </p>
      )}
      <ConfirmDialog
        open={!!pendingBackup}
        onOpenChange={(isOpen) => !isOpen && setPendingBackup(null)}
        title="ייבוא נתונים"
        description={
          pendingBackup &&
          `נמצאו ${pendingBackup.data.Player.length} שחקנים ו-${pendingBackup.data.Game.length} משחקים. הם יחליפו את כל הנתונים ${club.code ? 'המשותפים, אצל כולם' : 'שבמכשיר'}.`
        }
        confirmLabel="החלף נתונים"
        busyLabel="מייבא..."
        busy={busy}
        onConfirm={handleRestore}
      />
      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="מחיקת כל הנתונים"
        description="פעולה זו בלתי הפיכה. כל השחקנים, המשחקים וקוד המנהל יימחקו מהמכשיר לצמיתות."
        confirmLabel="מחק הכל"
        busyLabel="מוחק..."
        busy={busy}
        onConfirm={handleDelete}
      />
    </div>
  );
}
