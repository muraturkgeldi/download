export function speak(txt: string, lang = "tr-TR", rate = 1) {
  try {
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = lang;
    u.rate = rate;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch (e) {
    console.warn("TTS not available:", e);
  }
}
