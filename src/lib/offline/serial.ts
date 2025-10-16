export async function nextSerial(key="carton", start=100000){
  const k = "seq_"+key; const cur = Number(localStorage.getItem(k) || start);
  localStorage.setItem(k, String(cur+1)); return cur;
}
