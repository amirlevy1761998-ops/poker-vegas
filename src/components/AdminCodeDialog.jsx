import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useAdmin } from '@/lib/AdminContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

const MIN_LENGTH = 4;

// Asks for the admin code. The first time, when none exists yet, lets the owner choose one.
export default function AdminCodeDialog({ open, onOpenChange }) {
  const { hasCode, unlock, createCode } = useAdmin();
  const [code, setCode] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCode('');
    setConfirmation('');
    setError('');
  }, [open]);

  const submit = async () => {
    if (hasCode) {
      if (!unlock(code)) return setError('קוד שגוי, נסה שוב');
    } else {
      if (code.length < MIN_LENGTH) return setError(`הקוד חייב להכיל לפחות ${MIN_LENGTH} תווים`);
      if (code !== confirmation) return setError('הקודים לא זהים, נסה שוב');
      try {
        await createCode(code);
      } catch {
        return setError('הקוד לא נשמר, נסה שוב');
      }
    }
    onOpenChange(false);
  };
  const inputClass = `bg-muted text-center text-lg tracking-widest ${error ? 'border-destructive' : ''}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-xs" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-lg text-right flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" />
            {hasCode ? 'כניסת מנהל' : 'בחירת קוד מנהל'}
          </DialogTitle>
          <DialogDescription className="text-right">
            {hasCode
              ? 'הזן קוד גישה לפתיחת מצב עריכה'
              : 'בחר קוד שיפתח את מצב העריכה במכשיר הזה. שמור אותו, תתבקש להזין אותו בכל כניסה.'}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Input
            type="password"
            placeholder="קוד גישה"
            aria-label="קוד גישה"
            autoComplete="off"
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setError('');
            }}
            className={inputClass}
            autoFocus
          />
          {!hasCode && (
            <Input
              type="password"
              placeholder="הקלד שוב"
              aria-label="הקלד שוב את הקוד"
              autoComplete="off"
              value={confirmation}
              onChange={(event) => {
                setConfirmation(event.target.value);
                setError('');
              }}
              className={inputClass}
            />
          )}
          {error && <p className="text-xs text-destructive text-center">{error}</p>}
          <Button type="submit" disabled={!code} className="w-full ">
            {hasCode ? 'כניסה' : 'שמור קוד'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
