import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Crown, Eye, LogOut, Share2, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAdmin } from '@/lib/AdminContext';
import {
  deleteClubAndAccount,
  formatCode,
  joinClub,
  leaveClub,
  manageClub,
  resetPassword,
} from '@/lib/cloud';
import { clearData, readLocalData } from '@/lib/db';

const ERRORS = {
  'club/not-found': 'הקוד לא נמצא. בדוק אותו עם מנהל השולחן.',
  'auth/invalid-credential': 'האימייל או הסיסמה שגויים.',
  'auth/wrong-password': 'הסיסמה שגויה.',
  'auth/user-not-found': 'האימייל או הסיסמה שגויים.',
  'auth/invalid-email': 'כתובת האימייל לא תקינה.',
  'auth/email-already-in-use': 'כבר יש חשבון עם האימייל הזה. עבור להתחברות.',
  'auth/weak-password': 'הסיסמה חייבת להכיל לפחות 6 תווים.',
  'auth/too-many-requests': 'יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.',
};
const errorText = (error) => ERRORS[error?.code] || 'הפעולה לא הצליחה. בדוק את החיבור לאינטרנט ונסה שוב.';

function Row({ icon: Icon, title, detail, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-4 text-right hover:bg-muted transition-colors rounded-xl"
    >
      <div
        className={`w-11 h-11 flex items-center justify-center rounded-full ${danger ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <p className={`text-sm font-medium ${danger ? 'text-destructive' : ''}`}>{title}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
    </button>
  );
}

// One small form for all four actions; `onSubmit` returns text to show, or nothing to close.
function FormDialog({ title, description, fields, submitLabel, busyText, danger, onSubmit, onClose, children }) {
  const [values, setValues] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (action) => {
    setBusy(true);
    setMessage('');
    try {
      const text = await action(values);
      if (text) setMessage(text);
      else return onClose();
    } catch (error) {
      setMessage(errorText(error));
    }
    setBusy(false);
  };
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !busy && onClose()}>
      <DialogContent className="bg-card max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-lg text-right">{title}</DialogTitle>
          <DialogDescription className="text-right">{description}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            run(onSubmit);
          }}
        >
          {fields.map(({ name, label, ...input }) => (
            <Input
              key={name}
              placeholder={label}
              aria-label={label}
              required
              dir={values[name] ? 'ltr' : 'rtl'}
              className="bg-muted"
              value={values[name] || ''}
              onChange={(event) => setValues({ ...values, [name]: event.target.value })}
              {...input}
            />
          ))}
          {busy && busyText && <p className="text-sm text-center text-muted-foreground">{busyText}</p>}
          {message && (
            <p role="status" className="text-sm text-center text-destructive">
              {message}
            </p>
          )}
          <Button
            type="submit"
            variant={danger ? 'destructive' : 'default'}
            className="w-full"
            disabled={busy}
          >
            {busy ? 'רגע...' : submitLabel}
          </Button>
          {children?.(run, busy)}
        </form>
      </DialogContent>
    </Dialog>
  );
}

const email = { name: 'email', label: 'אימייל', type: 'email', autoComplete: 'email' };
const password = { name: 'password', label: 'סיסמה', type: 'password' };

export default function ClubSection() {
  const { club, isAdmin } = useAdmin();
  const [dialog, setDialog] = useState(null);
  const [isNew, setIsNew] = useState(true);
  const [notice, setNotice] = useState('');
  const close = () => setDialog(null);

  const manage = async ({ email, password }) => {
    const uploaded = await manageClub({ email, password, isNew, localData: await readLocalData() });
    if (uploaded) await clearData();
  };
  const share = async () => {
    const code = formatCode(club.code);
    const text = `הצטרפו לשולחן שלנו ב-Poker Vegas PT. קוד ההצטרפות: ${code}`;
    setNotice('');
    try {
      if (Capacitor.isNativePlatform()) await Share.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setNotice('ההזמנה הועתקה. הדבק אותה בקבוצה.');
      }
    } catch (error) {
      if (!/cancel/i.test(error?.message || '')) setNotice('השיתוף לא הצליח. אפשר להעתיק את הקוד ידנית.');
    }
  };

  return (
    <section className="panel rounded-3xl p-2">
      <div className="flex items-center gap-2 px-3 pt-3 pb-1 text-sm font-medium text-muted-foreground">
        <Users className="w-4 h-4" />
        שולחן משותף
      </div>

      {!club.code && (
        <>
          <Row
            icon={Eye}
            title="הצטרפות עם קוד"
            detail="צפה בעדכונים של השולחן בזמן אמת"
            onClick={() => setDialog('join')}
          />
          <Row
            icon={Crown}
            title="אני מנהל השולחן"
            detail="שתף את הנתונים עם החברים. רק אתה תוכל לעדכן"
            onClick={() => setDialog('manage')}
          />
        </>
      )}

      {club.code && (
        <>
          {club.missing && (
            <p role="alert" className="m-3 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
              השולחן הזה נמחק על ידי המנהל.
            </p>
          )}
          {isAdmin ? (
            <>
              <div className="m-2 rounded-2xl table-surface p-4 text-center">
                <p className="text-xs text-white/70">קוד הצטרפות לחברים</p>
                <p
                  dir="ltr"
                  className="select-text text-2xl font-bold tracking-wider"
                  data-testid="club-code"
                >
                  {formatCode(club.code)}
                </p>
                <p className="mt-1 text-xs text-white/70">מי שמחזיק בקוד רואה הכול חוץ ממספרי טלפון</p>
              </div>
              <Row icon={Share2} title="הזמנת חברים" detail="שלח את הקוד בהודעה" onClick={share} />
            </>
          ) : (
            <div className="p-3">
              <p className="text-sm font-medium">אתה במצב צפייה</p>
              <p className="text-xs text-muted-foreground">רק מנהל השולחן יכול לעדכן</p>
            </div>
          )}
          <Row
            icon={LogOut}
            title={isAdmin ? 'התנתקות' : 'יציאה מהשולחן'}
            detail={isAdmin ? club.email : 'אפשר להצטרף שוב עם אותו קוד'}
            onClick={() => setDialog('leave')}
          />
          {isAdmin && (
            <Row
              danger
              icon={Trash2}
              title="מחיקת החשבון והשולחן"
              detail="מוחק את כל הנתונים אצל כולם"
              onClick={() => setDialog('delete')}
            />
          )}
        </>
      )}
      {notice && (
        <p role="status" className="p-3 text-center text-sm text-muted-foreground">
          {notice}
        </p>
      )}

      {dialog === 'join' && (
        <FormDialog
          title="הצטרפות לשולחן"
          description="הקלד את הקוד שקיבלת ממנהל השולחן."
          fields={[{ name: 'code', label: 'קוד הצטרפות', autoCapitalize: 'characters', autoComplete: 'off' }]}
          submitLabel="הצטרף"
          onSubmit={({ code }) => joinClub(code)}
          onClose={close}
        />
      )}
      {dialog === 'manage' && (
        <FormDialog
          key={String(isNew)}
          title={isNew ? 'פתיחת שולחן משותף' : 'התחברות מנהל'}
          description={
            isNew
              ? 'בחר סיסמה חדשה לאפליקציה הזו, לא את סיסמת האימייל שלך. הנתונים שבמכשיר יעלו לשולחן המשותף.'
              : 'התחבר כדי לעדכן את השולחן מהמכשיר הזה.'
          }
          fields={[email, { ...password, autoComplete: isNew ? 'new-password' : 'current-password' }]}
          submitLabel={isNew ? 'פתח שולחן' : 'התחבר'}
          busyText="מעלה את הנתונים. זה יכול לקחת עד דקה, אל תסגור את האפליקציה."
          onSubmit={manage}
          onClose={close}
        >
          {(run, busy) => (
            <div className="flex justify-between">
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setIsNew(!isNew)}>
                {isNew ? 'כבר יש לי חשבון' : 'פתיחת חשבון'}
              </Button>
              {!isNew && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    run(async (values) => {
                      if (!values.email) return 'הקלד קודם את האימייל.';
                      await resetPassword(values.email);
                      return 'אם יש חשבון כזה, נשלח אליו קישור לאיפוס.';
                    })
                  }
                >
                  שכחתי סיסמה
                </Button>
              )}
            </div>
          )}
        </FormDialog>
      )}
      {dialog === 'leave' && (
        <FormDialog
          title={isAdmin ? 'להתנתק?' : 'לצאת מהשולחן?'}
          description={
            isAdmin
              ? 'הנתונים נשארים שמורים. התחבר שוב כדי לעדכן.'
              : 'הנתונים של השולחן לא יוצגו יותר במכשיר הזה.'
          }
          fields={[]}
          submitLabel={isAdmin ? 'התנתק' : 'צא מהשולחן'}
          onSubmit={leaveClub}
          onClose={close}
        />
      )}
      {dialog === 'delete' && (
        <FormDialog
          danger
          title="מחיקת החשבון והשולחן"
          description="כל השחקנים והמשחקים יימחקו לצמיתות, אצלך ואצל כל החברים. כדאי ליצור גיבוי קודם. הקלד את הסיסמה כדי לאשר."
          fields={[{ ...password, autoComplete: 'current-password' }]}
          submitLabel="מחק לצמיתות"
          busyText="מוחק. זה יכול לקחת עד דקה, אל תסגור את האפליקציה."
          onSubmit={({ password }) => deleteClubAndAccount(password)}
          onClose={close}
        />
      )}
    </section>
  );
}
