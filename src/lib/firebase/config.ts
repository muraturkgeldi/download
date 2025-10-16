
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCt01HuQzB5oSQoR8BvAhPixwXqSHEvoqE",
  authDomain: "desktopsimulation-d8629.firebaseapp.com",
  projectId: "desktopsimulation-d8629",
  storageBucket: "desktopsimulation-d8629.appspot.com",
  messagingSenderId: "410705202835",
  appId: "1:410705202835:web:db4e159485744918cac766",
  measurementId: "G-8HB1WQX3NE"
};


// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// offline cache (tek tab önerilir; conflict durumunda yakala)
if (typeof window !== 'undefined') {
  enableIndexedDbPersistence(db).catch((err) => {
    console.warn("IndexedDB persistence kapalı (muhtemel çoklu sekme):", err?.code || err);
  });
}


export { app, auth };

    