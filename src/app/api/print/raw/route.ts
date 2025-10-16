import { NextResponse } from "next/server";
import net from "net";
export async function POST(req:Request){
  const { raw, host, port } = await req.json();
  await new Promise<void>((res,rej)=>{
    const s = net.connect(port||9100, host, ()=> { s.write(raw); s.end(); });
    s.on("error", rej); s.on("close", ()=> res());
  });
  return NextResponse.json({ ok:true });
}
