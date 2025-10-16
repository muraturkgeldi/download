import { toast } from "@/hooks/use-toast";

export function alertOK(msg="Tamam"){
  try{ navigator.vibrate?.([30]); }catch{}
  toast({
    title: msg
  });
}

export function alertBad(msg="HATALI OKUMA!"){
  try{ navigator.vibrate?.([120,80,120]); }catch{}
  try{
    const el=document.body;
    el.style.transition="background 0.1s";
    el.style.background="rgba(255,0,0,0.35)";
    setTimeout(()=> {
      if (el) el.style.background=""
    }, 220);
  }catch{}
  try{
    const u = new SpeechSynthesisUtterance(msg);
    u.lang="tr-TR"; u.rate=1.1; 
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }catch{}
  toast({
    title: msg,
    variant: 'destructive'
  });
}

export function eqBarcode(a?:string,b?:string){
  const na=(a||"").trim().toUpperCase(); 
  const nb=(b||"").trim().toUpperCase();
  return na===nb;
}
