import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { Preferences } from '@capacitor/preferences';
import { getClub, onClubChange } from '@/lib/cloud';

// In a shared club the signed-in owner is the admin. Without one, a code on this device
// keeps guests from editing by accident. It is not encryption.
const UNLOCKED_KEY = 'poker_admin_unlocked';
const CODE_KEY = 'poker_admin_code';
const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const club = useSyncExternalStore(onClubChange, getClub);
  const [isUnlocked, setIsUnlocked] = useState(() => sessionStorage.getItem(UNLOCKED_KEY) === 'true');
  const [savedCode, setSavedCode] = useState(undefined);

  useEffect(() => {
    Preferences.get({ key: CODE_KEY }).then(({ value }) => setSavedCode(value));
  }, []);

  const setUnlocked = () => {
    sessionStorage.setItem(UNLOCKED_KEY, 'true');
    setIsUnlocked(true);
  };
  const unlock = (code) => {
    if (!savedCode || code !== savedCode) return false;
    setUnlocked();
    return true;
  };
  const createCode = async (code) => {
    await Preferences.set({ key: CODE_KEY, value: code });
    setSavedCode(code);
    setUnlocked();
  };
  const lock = () => {
    sessionStorage.removeItem(UNLOCKED_KEY);
    setIsUnlocked(false);
  };
  const reset = async () => {
    await Preferences.remove({ key: CODE_KEY });
    setSavedCode(null);
    lock();
  };

  if (savedCode === undefined) return null;
  const isAdmin = club.code ? club.isOwner : isUnlocked;
  return (
    <AdminContext.Provider value={{ club, isAdmin, hasCode: !!savedCode, unlock, lock, createCode, reset }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
