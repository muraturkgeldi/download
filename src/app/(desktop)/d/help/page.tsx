"use client";
export default function HelpCenter(){
  const tips=[
    { id:"scan", title:"Tarama", src:"/help_tips/scan_basic.mp4" },
    { id:"preflight", title:"Preflight", src:"/help_tips/print_preflight.mp4" },
    { id:"lock_handoff", title:"Lock Devretme", src:"/help_tips/lock_handoff.mp4" },
  ];
  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {tips.map(t=>(
        <div key={t.id} className="rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">{t.title}</div>
          <video width="100%" playsInline controls src={t.src} className="rounded-xl border border-white/10"/>
        </div>
      ))}
    </div>
  );
}
