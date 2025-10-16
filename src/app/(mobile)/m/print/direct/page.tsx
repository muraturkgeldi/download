"use client";
import { useState } from "react";
import { serialConnect } from "@/lib/print/webserial";
import { usbConnect } from "@/lib/print/webusb";

export default function DirectPrint(){
  const [conn,setConn]=useState<any>(null);
  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Direkt Yazıcı Bağlantısı</div>
      <div className="flex gap-2">
        <button onClick={async()=> setConn(await serialConnect())} className="px-3 py-2 rounded bg-white/10">Web Serial</button>
        <button onClick={async()=> setConn(await usbConnect())} className="px-3 py-2 rounded bg-white/10">WebUSB</button>
      </div>
      <textarea id="z" className="w-full h-40 rounded bg-white/10 p-2 font-mono" placeholder="ZPL/TSPL/PPLB komutu yaz"/>
      <div className="flex gap-2">
        <button onClick={async()=> conn?.send((document.getElementById("z") as HTMLTextAreaElement).value)} className="px-3 py-2 rounded bg-emerald-700">Gönder</button>
        <button onClick={async()=> conn?.close()} className="px-3 py-2 rounded bg-rose-700">Kapat</button>
      </div>
      <div className="text-xs opacity-70">Not: WebUSB/Serial sadece HTTPS ve kullanıcı etkileşimiyle çalışır. Endpoint/baud cihazınıza göre ayarlayın.</div>
    </div>
  );
}
