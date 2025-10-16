"use client";
export default function HelpMenu({ tourIds }:{ tourIds:string[] }){
  function resetTours(){
    tourIds.forEach(id=> localStorage.removeItem(`tour_${id}`));
    alert("Turlar sıfırlandı. Sayfayı yenileyince tekrar gösterilecek.");
  }
  return (
    <div className="fixed bottom-4 right-4 z-[50] flex gap-2">
      <a href="/docs" className="px-3 py-2 rounded-full bg-white/10 text-xs border border-white/10">El Kitabı</a>
      <a href="/docs/putaway" className="px-3 py-2 rounded-full bg-white/10 text-xs border border-white/10">Kısa Video</a>
      <button onClick={resetTours} className="px-3 py-2 rounded-full bg-white/10 text-xs border border-white/10">Turu Yeniden Başlat</button>
    </div>
  );
}
