import { NextResponse } from "next/server";
import net from "net";

export async function POST(req:Request){
  const { ip, port = 9100, data } = await req.json();
  if (!ip || !data) return NextResponse.json({ok:false, error:"ip/data required"},{status:400});

  const zpl = typeof data === "string" ? data : JSON.stringify(data);
  await new Promise<void>((resolve, reject)=>{
    const socket = new net.Socket();
    socket.setTimeout(5000);
    socket.connect(port, ip, ()=>{
      socket.write(zpl, ()=>{ socket.end(); resolve(); });
    });
    socket.on("error", reject);
    socket.on("timeout", ()=>{ socket.destroy(new Error("timeout") as any); reject(new Error("timeout")); });
  });
  return NextResponse.json({ ok:true });
}
