"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getAuth } from "firebase/auth";
import { useEffect, useState } from "react";

export function useLiveCounts(){
  const uid = getAuth().currentUser?.uid || "__";
  const [pendingTasks,setPendingTasks] = useState(0);
  const [myTasks,setMyTasks]         = useState(0);
  const [openMR,setOpenMR]           = useState(0);

  useEffect(()=>{
    const unsub1 = onSnapshot(
      query(collection(db,"picking_tasks"), where("status","==","pending")),
      s=> setPendingTasks(s.size)
    );
    const unsub2 = onSnapshot(
      query(collection(db,"picking_tasks"), where("assignedTo","==",uid)),
      s=> setMyTasks(s.docs.filter(d => (d.data() as any).status!=="done").length)
    );
    const unsub3 = onSnapshot(
      query(collection(db,"material_requests"), where("status","in",["open","released"])),
      s=> setOpenMR(s.size)
    );
    return ()=>{ unsub1(); unsub2(); unsub3(); };
  },[uid]);

  return { pendingTasks, myTasks, openMR };
}

    