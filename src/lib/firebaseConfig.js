// The web-app config from the Firebase console. Public by design: firestore.rules guard the data.
// Set to null to hide the sharing features and keep all data on the device.
const config = {
  apiKey: 'AIzaSyAOIIrWkDkxPpuarsG1h2v38F53ayKaHGM',
  authDomain: 'poker-vegas-8ab77.firebaseapp.com',
  projectId: 'poker-vegas-8ab77',
  storageBucket: 'poker-vegas-8ab77.firebasestorage.app',
  messagingSenderId: '378749696221',
  appId: '1:378749696221:web:cc37d328ffa37b082a0334',
};

export const emulator = import.meta.env?.VITE_FIREBASE_EMULATOR === 'true';
export const firebaseConfig = emulator
  ? { apiKey: 'demo', projectId: 'demo-poker', authDomain: 'demo-poker.firebaseapp.com', appId: 'demo' }
  : config;
