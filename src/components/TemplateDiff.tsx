"use client";
import { diffWords } from "diff";

export default function TemplateDiff({ oldText, newText }:{ oldText:string; newText:string }){
  const parts = diffWords(oldText||"", newText||"");
  return (
    <pre className="whitespace-pre-wrap text-xs font-mono leading-5 p-3 rounded-xl bg-white/5 border border-white/10">
      {parts.map((p,i)=>(
        <span key={i} className={
          p.added ? "bg-emerald-900/40 px-0.5 rounded"
          : p.removed ? "bg-rose-900/40 line-through px-0.5 rounded"
          : ""
        }>{p.value}</span>
      ))}
    </pre>
  );
}
