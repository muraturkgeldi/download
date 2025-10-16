"use client";
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { app } from "@/lib/firebase/config";

export default function Login(){
  const r = useRouter();
  const auth = getAuth(app);
  const { toast } = useToast();
  const [email,setEmail] = useState("");
  const [pass,setPass]   = useState("");
  const [show,setShow]   = useState(false);
  const [err,setErr]     = useState<string|null>(null);
  const [busy,setBusy]   = useState(false);
  const passRef = useRef<HTMLInputElement>(null);

  useEffect(()=>{ 
    // emailRef.current?.focus(); // assuming you have an emailRef
  },[]);

  async function onSubmit(e?: React.FormEvent){
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setErr(null);
    try{
      await signInWithEmailAndPassword(auth, email.trim(), pass);
      // AuthProvider will handle the redirection
    }catch(e:any){
      let errorMessage = "Giriş başarısız. Lütfen bilgilerinizi kontrol edin.";
      if (e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' || e.code === 'auth/user-not-found' || e.code === 'auth/invalid-email') {
        errorMessage = 'Geçersiz e-posta veya şifre. Lütfen tekrar deneyin.';
      }
      setErr(errorMessage);
      toast({
        title: 'Giriş Başarısız',
        description: errorMessage,
        variant: 'destructive',
      });
    }finally{ setBusy(false); }
  }

  async function onForgot(e: React.MouseEvent){
    e.preventDefault();
    if (!email) {
        const msg = "Şifre sıfırlamak için e-postayı girin.";
        setErr(msg);
        toast({ title: 'E-posta Gerekli', description: msg, variant: 'destructive' });
        return;
    }
    try {
        await sendPasswordResetEmail(auth, email.trim());
        toast({ title: 'E-posta Gönderildi', description: "Sıfırlama e-postası gönderildi."});
    } catch (e: any) {
        setErr(e.message);
        toast({ title: 'Hata', description: e.message, variant: 'destructive' });
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-xl font-bold">Kullanıcı Girişi</CardTitle>
        <CardDescription>Hesabınıza erişmek için bilgilerinizi girin</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-posta</Label>
            <Input
              id="email"
              tabIndex={1}
              value={email}
              onChange={e=>setEmail(e.target.value)}
              placeholder="ornek@firma.com"
              type="email"
              autoCapitalize="off"
              autoCorrect="off"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Parola</Label>
            <div className="relative">
              <Input
                id="password"
                ref={passRef}
                tabIndex={2}
                value={pass}
                onChange={e=>setPass(e.target.value)}
                placeholder="••••••••"
                type={show ? "text":"password"}
                onKeyDown={(e)=>{ if(e.key==="Enter") onSubmit(); }}
              />
              <button 
                type="button" 
                onMouseDown={()=>setShow(true)} 
                onMouseUp={()=>setShow(false)}
                onMouseLeave={()=>setShow(false)}
                onTouchStart={()=>setShow(true)}
                onTouchEnd={()=>setShow(false)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs opacity-80"
              >
                👁️
              </button>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button
            tabIndex={3}
            type="submit"
            disabled={busy}
            className="w-full"
          >
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {busy ? "Giriş yapılıyor…" : "Giriş"}
          </Button>

          {err && <p className="text-sm text-destructive">{err}</p>}
          
          <div className="text-sm text-center text-muted-foreground">
            <Link href="/register" className="text-primary hover:underline">
              Kayıt ol
            </Link>
            <span className="mx-2">•</span>
            <button type="button" tabIndex={99} onClick={onForgot} className="text-primary hover:underline">
                Şifremi unuttum
            </button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
