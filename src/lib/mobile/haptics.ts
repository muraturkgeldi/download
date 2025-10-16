export function buzzOk(){ try{ navigator.vibrate?.(30); }catch{} }
export function buzzErr(){ try{ navigator.vibrate?.([20,60,20]); }catch{} }
