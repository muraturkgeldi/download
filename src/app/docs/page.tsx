export default function Docs(){
  const items = [
    { href:"/docs/mobil-rcv", title:"Mobil — RCV (Alım)" },
    { href:"/docs/putaway",   title:"Putaway Runner" },
    { href:"/docs/pick",      title:"Pick Runner & Rota" },
    { href:"/docs/ship",      title:"Sevkiyat & Etiketler" },
    { href:"/docs/eod",       title:"Gün Sonu (EOD) & CC" },
    { href:"/docs/yazici",    title:"Yazıcılar (Argox/HP)" },
    { href:"/docs/sorun",     title:"Sorun Giderme" }
  ];
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4 text-sm bg-background text-foreground min-h-screen">
      <h1 className="text-2xl font-bold">WMS Kullanıcı El Kitabı</h1>
      <p className="opacity-70">Güncel sürüm: {process.env.NEXT_PUBLIC_BASE_URL}</p>
      <ul className="list-disc pl-6 space-y-2">
        {items.map(x=> <li key={x.href}><a className="text-emerald-400 underline" href={x.href}>{x.title}</a></li>)}
      </ul>
    </div>
  );
}
