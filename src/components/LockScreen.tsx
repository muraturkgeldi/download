"use client";
import { useState } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAppStore } from "@/hooks/useAppStore";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { logEvent } from "@/utils/logEvent";

async function sha256Hex(input: string) {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export default function LockScreen() {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [time, setTime] = useState('');
  const [date, setDate] = useState('');

  const { uid } = useAppStore((s) => s.session);
  const user = { uid, displayName: useAppStore((s) => s.session.email), photoURL: "" } // Placeholder for now

  // This should be in a separate component or hook, but for simplicity...
  useState(() => {
    const updateDateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setDate(now.toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
    };
    updateDateTime();
    const timer = setInterval(updateDateTime, 1000);
    return () => clearInterval(timer);
  });

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }


  const verify = async () => {
    setIsLoading(true);
    setErr(null);
    if (!uid) return;

    const secRef = doc(db, "users", uid);
    const snap = await getDoc(secRef);
    const sec = snap.data() || {};
    
    const expected = sec.pinHash as string | undefined;
    if (!expected) { 
      setErr("PIN tanımlı değil."); 
      logEvent({action: "PIN_VERIFY_FAILED", details: 'No PIN hash set', userId: uid, severity: 'warn'});
      setIsLoading(false);
      return; 
    }

    const given = await sha256Hex(pin);
    if (given !== sec.pinHash) { 
      setErr("PIN hatalı."); 
      logEvent({action: "PIN_VERIFY_FAILED", details: 'Incorrect PIN', userId: uid, severity: 'error'});
      setIsLoading(false);
      setPin("");
      return; 
    }
    
    logEvent({action: "PIN_VERIFY_SUCCESS", userId: uid, severity: 'info'});
    await setDoc(secRef, { locked: false, lastUnlockAt: serverTimestamp() }, { merge: true });
    setIsLoading(false);
  };
  
  const handleDigit = (digit: string) => {
    if (isLoading || pin.length >= 4) return;
    setPin(pin + digit);
  };

  const handleBackspace = () => {
     if (isLoading) return;
    setPin(pin.slice(0, -1));
    setErr('');
  };

  // Enter tuşu ile gönderme
  useState(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length > 0) {
        verify();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, isLoading]);


  return (
    <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="h-screen w-screen bg-cover bg-center relative flex flex-col items-center justify-center text-white" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?q=80&w=2070&auto=format&fit=crop')"}}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-2xl" />
      <div className="absolute top-10 text-center z-10">
          <h1 className="text-7xl font-bold">{time}</h1>
          <p className="text-xl">{date}</p>
      </div>
      <motion.div 
        className="z-10 flex flex-col items-center justify-center text-center"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
      >
        <Avatar className="w-24 h-24 mb-4 border-2 border-white">
            {user?.photoURL && <AvatarImage src={user.photoURL} alt={user.displayName || 'Kullanıcı'} />}
            <AvatarFallback className="text-3xl bg-black/20">{getInitials(user?.displayName)}</AvatarFallback>
        </Avatar>
        <h2 className="text-2xl font-semibold mb-2">{user?.displayName || 'Kullanıcı'}</h2>
        <p className="text-sm text-muted-foreground mb-4">PIN kodunuzu girin</p>
        
        <div className="flex space-x-3 mt-2 h-6 items-center">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full border transition-all ${
                i < pin.length ? "bg-primary border-primary" : "border-gray-400"
              }`}
            ></div>
          ))}
        </div>

        {err && <p className="text-red-400 text-sm h-5 mt-2">{err}</p>}
        {!err && <div className="h-5 mt-2" />}

        <div className="grid grid-cols-3 gap-4 mt-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((key) => (
            <button
              key={key}
              onClick={() => handleDigit(String(key))}
              className="w-20 h-20 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition text-2xl font-semibold backdrop-blur-sm"
              disabled={isLoading}
            >
              {key}
            </button>
          ))}
           <button
              onClick={handleBackspace}
              className="w-20 h-20 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition text-lg font-semibold backdrop-blur-sm"
              disabled={isLoading}
            >
             Sil
            </button>
             <button
              key={0}
              onClick={() => handleDigit("0")}
              className="w-20 h-20 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition text-2xl font-semibold backdrop-blur-sm"
              disabled={isLoading}
            >
              0
            </button>
            <Button
              onClick={verify}
              className="w-20 h-20 flex items-center justify-center rounded-full bg-primary/80 hover:bg-primary active:scale-95 transition text-lg font-semibold backdrop-blur-sm text-primary-foreground"
              disabled={isLoading || pin.length < 4}
            >
              {isLoading ? <Loader2 className="animate-spin" /> : "Giriş"}
            </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
