// Shared club: the owner writes, anyone holding the join code reads, live.
// Who may write is enforced by firestore.rules on the server, not by this file.
import { Preferences } from '@capacitor/preferences';
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { emulator, firebaseConfig } from '@/lib/firebaseConfig';

const TABLES = ['Player', 'Game', 'BuyIn', 'GameResult'];
const PHONES = 'PlayerPhone'; // readable by the owner only
const CODE_KEY = 'poker_club_code';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 12;
const BATCH_SIZE = 400;

export const cloudAvailable = !!firebaseConfig;

let auth;
let store;
if (cloudAvailable) {
  const app = initializeApp(firebaseConfig);
  // getAuth() hangs inside an iOS web view; naming the persistence avoids that.
  auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
  store = initializeFirestore(app, { localCache: persistentLocalCache(), ignoreUndefinedProperties: true });
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(store, '127.0.0.1', 8080);
  }
}

// ---------- state the screens can watch ----------

let club = { code: null, isOwner: false, email: null, missing: false };
let tables = {};
let unsubscribers = [];
const stateListeners = new Set();
const dataListeners = new Set();
const errorListeners = new Set();

export const getClub = () => club;
const subscribeTo = (set) => (listener) => {
  set.add(listener);
  return () => set.delete(listener);
};
export const onClubChange = subscribeTo(stateListeners);
export const onDataChange = subscribeTo(dataListeners);
export const onWriteError = subscribeTo(errorListeners);

function setClub(next) {
  club = next;
  stateListeners.forEach((listener) => listener());
}

const clubDoc = (code) => doc(store, 'clubs', code);
const tableRef = (name, code = club.code) => collection(store, 'clubs', code, name);

function deferred() {
  const result = {};
  result.promise = new Promise((resolve) => (result.resolve = resolve));
  return result;
}

function disconnect() {
  unsubscribers.forEach((unsubscribe) => unsubscribe());
  unsubscribers = [];
  tables = {};
}

function connect(code) {
  disconnect();
  const isOwner = !!club.isOwner;
  for (const name of isOwner ? [...TABLES, PHONES] : TABLES) {
    const first = deferred();
    const table = { rows: [], ready: first.promise };
    tables[name] = table;
    unsubscribers.push(
      onSnapshot(
        tableRef(name, code),
        (snapshot) => {
          table.rows = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
          first.resolve();
          dataListeners.forEach((listener) => listener());
        },
        () => first.resolve(),
      ),
    );
  }
  unsubscribers.push(
    onSnapshot(
      clubDoc(code),
      (snapshot) => {
        // Only the server can say that a club is gone; an empty offline cache cannot.
        const missing = !snapshot.exists() && !snapshot.metadata.fromCache;
        if (missing !== club.missing) setClub({ ...club, missing });
      },
      () => {},
    ),
  );
}

async function open(code, isOwner) {
  await Preferences.set({ key: CODE_KEY, value: JSON.stringify({ code, isOwner }) });
  club = { code, isOwner, email: isOwner ? auth.currentUser.email : null, missing: false };
  connect(code);
  setClub(club);
}

async function close() {
  await Preferences.remove({ key: CODE_KEY });
  disconnect();
  setClub({ code: null, isOwner: false, email: null, missing: false });
}

// Called once before the first screen is drawn. Works offline.
export async function startCloud() {
  if (!cloudAvailable) return;
  const { value } = await Preferences.get({ key: CODE_KEY });
  if (!value) return;
  await auth.authStateReady();
  const saved = JSON.parse(value);
  const isOwner = saved.isOwner && !!auth.currentUser;
  club = { code: saved.code, isOwner, email: isOwner ? auth.currentUser.email : null, missing: false };
  connect(saved.code);
}

// ---------- joining and managing ----------

export const formatCode = (code) => code.match(/.{1,4}/g).join('-');
const cleanCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}

export async function joinClub(text) {
  const code = cleanCode(text);
  const found = code.length === CODE_LENGTH && (await getDocFromServer(clubDoc(code))).data()?.ready;
  if (!found) throw Object.assign(new Error('No such club'), { code: 'club/not-found' });
  await open(code, false);
}

// Signs the owner in. The first time, opens the club and uploads what is on this device.
// `ready` is written last, so an interrupted upload is repeated on the next sign-in.
// Returns true when the data of this device was uploaded.
export async function manageClub({ email, password, isNew, localData }) {
  const signIn = isNew ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  const { user } = await signIn(auth, email.trim(), password);
  const owned = await getDocsFromServer(query(collection(store, 'clubs'), where('owner', '==', user.uid)));
  const existing = owned.docs[0];
  if (existing?.data().ready) {
    await open(existing.id, true);
    return false;
  }
  const code = existing?.id ?? newCode();
  if (!existing) await setDoc(clubDoc(code), { owner: user.uid, ready: false });
  await replaceTables(code, localData);
  await updateDoc(clubDoc(code), { ready: true });
  await open(code, true);
  return true;
}

export const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());

export async function leaveClub() {
  const wasOwner = club.isOwner;
  await close();
  if (wasOwner) await signOut(auth);
}

// Deletes the shared data first: once the club document is gone the rules refuse the rest.
export async function deleteClubAndAccount(password) {
  const user = auth.currentUser;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  const { code } = club;
  await replaceTables(code, Object.fromEntries(TABLES.map((name) => [name, []])));
  await deleteDoc(clubDoc(code));
  await close();
  await deleteUser(user);
}

// ---------- rows ----------

// Firestore keeps the write and sends it when the phone is back online, so a game night with
// bad reception must not freeze: wait briefly for the server, then carry on.
async function commit(batch) {
  let waiting = true;
  const sent = batch.commit().catch((error) => {
    if (waiting) throw error;
    errorListeners.forEach((listener) => listener(error));
  });
  await Promise.race([sent, new Promise((resolve) => setTimeout(resolve, navigator.onLine ? 4000 : 300))]);
  waiting = false;
}

function putRow(batch, code, name, { id, ...row }, order) {
  if (name === 'Player') {
    const { phone, ...visible } = row;
    batch.set(doc(tableRef(name, code), id), { ...visible, order });
    if (phone) batch.set(doc(tableRef(PHONES, code), id), { phone });
    else batch.delete(doc(tableRef(PHONES, code), id));
  } else batch.set(doc(tableRef(name, code), id), { ...row, order });
}

// Waits for the server on every batch. New rows go in before old ones are taken out.
async function replaceTables(code, data) {
  const steps = [];
  for (const name of TABLES) {
    data[name].forEach((row, index) => steps.push((batch) => putRow(batch, code, name, row, index)));
  }
  for (const name of [...TABLES, PHONES]) {
    const kept = new Set(data[name === PHONES ? 'Player' : name].map((row) => row.id));
    const current = await getDocsFromServer(tableRef(name, code));
    current.docs
      .filter((item) => !kept.has(item.id))
      .forEach((item) => steps.push((batch) => batch.delete(item.ref)));
  }
  // A player step can hold two writes, and a batch may hold at most 500.
  for (let i = 0; i < steps.length; i += BATCH_SIZE / 2) {
    const batch = writeBatch(store);
    steps.slice(i, i + BATCH_SIZE / 2).forEach((step) => step(batch));
    await batch.commit();
  }
}

export const cloudTables = {
  async load(name) {
    await tables[name].ready;
    const rows = [...tables[name].rows].sort((a, b) =>
      a.created_date < b.created_date ? -1 : a.created_date > b.created_date ? 1 : a.order - b.order,
    );
    let phones = new Map();
    if (name === 'Player' && club.isOwner) {
      await tables[PHONES].ready;
      phones = new Map(tables[PHONES].rows.map((row) => [row.id, row.phone]));
    }
    return rows.map(({ order, ...row }) =>
      phones.has(row.id) ? { ...row, phone: phones.get(row.id) } : row,
    );
  },
  async create(name, rows) {
    for (let i = 0; i < rows.length; i += BATCH_SIZE / 2) {
      const batch = writeBatch(store);
      rows.slice(i, i + BATCH_SIZE / 2).forEach((row, j) => putRow(batch, club.code, name, row, i + j));
      await commit(batch);
    }
  },
  async update(name, id, changes) {
    const batch = writeBatch(store);
    const { phone, ...visible } = changes;
    batch.update(doc(tableRef(name), id), name === 'Player' ? visible : changes);
    if (name === 'Player' && 'phone' in changes) {
      const ref = doc(tableRef(PHONES), id);
      if (phone) batch.set(ref, { phone });
      else batch.delete(ref);
    }
    await commit(batch);
  },
  async delete(name, id) {
    const batch = writeBatch(store);
    batch.delete(doc(tableRef(name), id));
    if (name === 'Player') batch.delete(doc(tableRef(PHONES), id));
    await commit(batch);
  },
  replace: (data) => replaceTables(club.code, data),
};
