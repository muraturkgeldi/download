import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { addDoc, collection } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { getStorage } from "firebase/storage";

export async function POST(req:Request){
  const storage = getStorage();
  const form = await req.formData();
  const type = String(form.get("type")||"other");
  const refId = String(form.get("ref")||"");
  const msg = String(form.get("msg")||"");
  const files = form.getAll("files") as File[];
  const media:any[]=[];
  for (const f of files){
    const r = ref(storage, `issues/${Date.now()}_${f.name}`);
    const buf = await f.arrayBuffer();
    await uploadBytes(r, new Uint8Array(buf), { contentType: f.type });
    media.push({ kind: f.type.startsWith("video")?"video":"image", url: await getDownloadURL(r) });
  }
  const d = await addDoc(collection(db,"issues"), { type, ref:refId, msg, media, by:"uid_current", at:Date.now(), status:"open" });
  return NextResponse.json({ ok:true, id:d.id });
}
