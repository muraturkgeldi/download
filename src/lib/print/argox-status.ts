import net from "net";
export async function argoxHS(host:string, port:number, timeoutMs=3000){
  return new Promise<string>((res, rej)=>{
    const sock = new net.Socket();
    let buf=""; const to=setTimeout(()=>{ sock.destroy(); rej(new Error("timeout")); }, timeoutMs);
    sock.connect(port, host, ()=> sock.write("~HS")); // host status
    sock.on("data", (d)=> buf += d.toString("utf8"));
    sock.on("error", rej);
    sock.on("close", ()=>{ clearTimeout(to); res(buf); });
  });
}

export function parseHS(raw:string){
  // Model, FW, paper, temp, ribbon, error flags (Argox dok.)
  // Örnek format üreticiye göre değişir, heuristikleyelim:
  const model = (raw.match(/MODEL[:=]\s*(.+)/i)||[])[1] || "";
  const fw    = (raw.match(/FIRMWARE[:=]\s*(.+)/i)||[])[1] || "";
  const paper = /PAPER\s*OK/i.test(raw) ? "OK" : (/PAPER\s*OUT/i.test(raw) ? "OUT" : "UNK");
  const head  = (raw.match(/TEMP[:=]\s*(\d+)/i)||[])[1] || "";
  return { model, fw, paper, head, raw };
}
