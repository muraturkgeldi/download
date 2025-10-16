"use client";
export default function Toggle({checked, onChange, label}:{checked:boolean; onChange:(v:boolean)=>void; label:string}){
  return (
    <button onClick={()=>onChange(!checked)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs
      ${checked ? "bg-emerald-600" : "bg-white/10"} transition`}>
      <span className={`inline-block w-9 h-5 rounded-full relative ${checked?"bg-black/30":"bg-black/20"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${checked?"right-0.5":"left-0.5"}`} />
      </span>
      <span className="opacity-90">{label}</span>
    </button>
  );
}
