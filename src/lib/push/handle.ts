export function onPushMessage(payload:any){
  if (payload?.data?.type==="collision"){
    navigator.vibrate?.([100,80,100]);
    // UI toast:
    window.dispatchEvent(new CustomEvent("toast",{ detail:{ type:"warn", msg:`Çarpışma: ${payload.data.a} ↔ ${payload.data.b}` }}));
  }
}
