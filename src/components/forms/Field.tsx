"use client";
export default function Field({
  label, placeholder, value, onChange, required, type="text", error
}:{
  label:string; placeholder?:string; value:any; onChange:(v:string)=>void;
  required?:boolean; type?:string; error?:string;
}){
  const missPh = !placeholder || placeholder.trim()==="";
  return (
    <label className="block space-y-1">
      <span className="text-xs text-white/70">{label}{required && " *"}</span>
      <input
        type={type}
        value={value} onChange={e=>onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error || missPh}
        className={`w-full px-3 py-2 rounded bg-white/10 outline-none
          ${ (error||missPh) ? "ring-2 ring-amber-500" : "ring-1 ring-white/10" }`}
      />
      <span className="text-[11px] text-amber-400">
        { error || (missPh ? "Bu alanın placeholder'ı tanımlı değil — lütfen örnek bir format verin." : "") }
      </span>
    </label>
  );
}
