"use client";
export default function useAudioCue(){
  function tone(freq:number, dur=120){
    try{
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type="sine"; o.frequency.value=freq; g.gain.value=0.05;
      o.start(); setTimeout(()=>{ o.stop(); ctx.close(); }, dur);
    }catch{}
  }
  return {
    ok: ()=> tone(880,120),
    warn: ()=> tone(440,200),
    err: ()=> { tone(220,200); setTimeout(()=>tone(180,200),220); }
  };
}
