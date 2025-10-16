"use client";
import { getAuth, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";
import { Power } from "lucide-react";


export default function SignOutButton({ variant = "default", className}: { variant?: "icon" | "default", className?: string}){
  const r = useRouter();
  const { toast } = useToast();
  const [busy,setBusy] = useState(false);

  async function doLogout(){
    if (busy) return;
    setBusy(true);
    try {
      await signOut(getAuth());
      // AuthProvider da /login'e alacak ama biz yine de yönlendirelim
      r.replace("/login");
    } catch(e:any) {
        toast({ title: "Hata", description: "Çıkış yapılamadı.", variant: "destructive"});
    } finally { 
        setBusy(false); 
    }
  }
  
  if (variant === 'icon') {
    return (
        <Button
            onClick={doLogout}
            variant="ghost"
            size="icon"
            disabled={busy}
            className={className}
            aria-label="Oturumu kapat"
        >
            <Power className="h-5 w-5" />
        </Button>
    )
  }

  return (
    <Button
      onClick={doLogout}
      aria-label="Oturumu kapat"
      variant="destructive"
      size="sm"
      className={className}
      disabled={busy}
    >
      {busy ? "Çıkılıyor…" : "Çıkış"}
    </Button>
  );
}
