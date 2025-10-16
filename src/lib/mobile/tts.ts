
"use client";

export function speak(text:string, lang="tr-TR", rate=1){
  try{ 
    const u = new SpeechSynthesisUtterance(text); 
    u.lang=lang; 
    u.rate=rate; 
    window.speechSynthesis.cancel(); 
    window.speechSynthesis.speak(u); 
  } catch(e) {
    console.warn("TTS not available:", e);
  }
}

export function buzz(pattern: VibratePattern){
  try {
    navigator.vibrate?.(pattern);
  } catch (e) {
    console.warn("Vibration not available:", e);
  }
}
