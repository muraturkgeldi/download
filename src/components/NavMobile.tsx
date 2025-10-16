"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { watchRole } from "@/lib/authRole";
import Link from "next/link";

export default function NavMobile(){
  const [role,setRole]=useState<string|null>(null);
  const [items,setItems]=useState<{key:string; label:string; href:string}[]>([]);
  useEffect(()=>watchRole(setRole),[]);
  useEffect(()=>{ (async()=>{
    const s=await getDoc(doc(db,"org_settings","main"));
    const menus = s.data()?.rbac?.menus?.mobile || {};
    const map: Record<string,{label:string;href:string;roles:string[]}> = {
      m_tasks:   { label:"📋 Görevler",  href:"/m/tasks",    roles:menus.m_tasks||[] },
      m_rcv:     { label:"📥 RCV",      href:"/m/rcv",      roles:menus.m_rcv||[] },
      m_putaway: { label:"➡️ Putaway",  href:"/m/putaway",  roles:menus.m_putaway||[] },
      m_pick:    { label:"🧺 Pick",     href:"/m/picking",  roles:menus.m_pick||[] },
      m_ship:    { label:"🚚 Sevkiyat", href:"/m/ship",     roles:menus.m_ship||[] },
      m_count:   { label:"🧮 Sayım",    href:"/m/count",    roles:menus.m_count||[] },
    };
    const out = Object.entries(map)
      .filter(([_,v])=> !v.roles.length || !role || v.roles.includes(role))
      .map(([k,v])=>({key:k,label:v.label,href:v.href}));
    setItems(out);
  })(); },[role]);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/5 border-t border-white/10 grid grid-cols-3 justify-around py-3">
      {items.map(it=>(
        <Link key={it.key} href={it.href}
           className="px-3 py-2 rounded-lg text-sm text-center">
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
