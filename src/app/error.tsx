"use client";
export default function GlobalError({ error }: { error: any }){
  return (
    <html><body className="p-8 text-sm bg-background text-foreground">
      <div className="text-lg font-semibold mb-2">Bir şeyler ters gitti.</div>
      <div className="opacity-70 mb-4">İşlem başarısız oldu. Lütfen tekrar deneyin.</div>
      <button onClick={()=>location.reload()} className="px-3 py-2 rounded bg-white/10">Yenile</button>
    </body></html>
  );
}