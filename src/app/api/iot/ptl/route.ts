import { NextResponse } from "next/server";
import mqtt from "mqtt";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

/** body: { deviceId, action: "light_on"|"light_off"|"blink", color?: "red"|"green"|"blue", text?:string } */
export async function POST(req:Request){
  const body = await req.json();
  const cfgSnap = await getDoc(doc(db,"org_settings","main"));
  const iot = (cfgSnap.exists() ? (cfgSnap.data() as any).iot : null) || {};
  const url = iot.mqttUrl; if (!url) return NextResponse.json({ ok:false, error:"missing mqttUrl" }, { status:400 });

  const cli = mqtt.connect(url, { username: iot.username, password: iot.password });
  const topic = `${iot.topicBase}/${String(body.deviceId)}`;
  const payload = JSON.stringify({ a: body.action, c: body.color||"green", t: body.text||"" });

  await new Promise<void>((res,rej)=>{
    cli.on("connect", ()=>{ cli.publish(topic, payload, { qos:0 }, (err)=>{ if(err) rej(err); else res(); cli.end(); }); });
    cli.on("error", rej);
    setTimeout(()=>rej(new Error("mqtt timeout")), 4000);
  });

  return NextResponse.json({ ok:true });
}
