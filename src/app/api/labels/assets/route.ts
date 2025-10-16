import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, setDoc, collection, getDocs, query, where, addDoc } from "firebase/firestore";
import { imageToGF } from "@/lib/zpl/gf";
import { imageToGFB } from "@/lib/zpl/gfb";
import { pickGfProfile } from "@/lib/zpl/asset-profile";
import { scanAssetNamesFromBody } from "@/lib/labels/scan-assets";

// Placeholder for a real logo cleaning function
async function cleanLogoPng(buffer: Buffer, profile: any): Promise<Buffer> {
  // In a real scenario, you'd use a library like sharp for this.
  console.log("Cleaning with profile:", profile);
  return buffer;
}

async function createTemplatePRs(oldName:string, newName:string){
  const qs = await getDocs(query(collection(db,"label_templates"), where("status","==","published")));
  for (const d of qs.docs){
    const r:any = d.data();
    if (scanAssetNamesFromBody(r.body||"").includes(oldName)){
      await addDoc(collection(db,"template_prs"), {
        templateId: d.id, from: oldName, to: newName, status: "open",
        createdAt: Date.now(), author: "system"
      });
    }
  }
}


export async function POST(req:Request){
  const body = await req.json();
  const { name, dataPng, mime, gf, cloneIfLocked, cleanKey } = body;
  if (!name) return NextResponse.json({ ok:false, error:"name required" }, { status:400 });

  const s = await getDoc(doc(db,"label_assets", name));
  const prevDoc = s.exists() ? s.data() as any : {};

  // Check for lock
  const templatesSnap = await getDocs(query(collection(db, "label_templates"), where("status", "==", "published")));
  const isUsedInPublished = templatesSnap.docs.some(d => (d.data().body || "").includes(`^XG${name}`));
  
  if (s.exists() && isUsedInPublished && !cloneIfLocked) {
    return NextResponse.json({ ok: false, error: "LOCKED", message: "Asset is used in published templates." }, { status: 423 });
  }

  if (cloneIfLocked) {
    const newName = `${name}_v${(prevDoc.version || 1) + 1}`;
    await createTemplatePRs(name, newName);
    return NextResponse.json({ ok: true, cloned: newName });
  }
  
  if (!dataPng) return NextResponse.json({ ok:false, error:"dataPng required" }, { status:400 });

  const prevVer = s.exists() ? Number((s.data() as any).version||0) : 0;
  
  const buf = Buffer.from(String(dataPng).split(",")[1], "base64");

  const chosenCleanKey = cleanKey || prevDoc?.defaultCleanKey || "medium";
  const profiles = prevDoc?.cleanProfiles||{
    light:{contrast:1.05,removeBg:false,despeckle:false,threshold:185},
    medium:{contrast:1.12,removeBg:true,despeckle:true,threshold:175},
    hard:{contrast:1.2,removeBg:true,despeckle:true,threshold:165}
  };
  const cleanedBuf = await cleanLogoPng(buf, profiles[chosenCleanKey]);
  const cleanedDataPng = `data:image/png;base64,${cleanedBuf.toString("base64")}`;

  const key = body.variantKey || "A6";
  const profKey = body.profileKey || "default";
  const prof = pickGfProfile(prevDoc, profKey);
  prof.dither = body.gf?.dither ?? prof.dither;
  prof.threshold = body.gf?.threshold ?? prof.threshold;
  

  const gfA = await imageToGF(cleanedBuf, { width: body.gf?.width, height: body.gf?.height, threshold: prof.threshold, dither: prof.dither });
  const gfB = await imageToGFB(cleanedBuf, { width: body.gf?.width, height: body.gf?.height, threshold: prof.threshold, dither: prof.dither });

  const payload = {
    name,
    mime: mime || "image/png",
    defaultCleanKey: chosenCleanKey,
    cleanProfiles: profiles,
    profiles: { ...(prevDoc?.profiles||{}), [profKey]: prof },
    variants: {
      ...(prevDoc?.variants||{}),
      [key]: { png: cleanedDataPng, gfA: gfA.zpl, gfB: gfB.zpl, w: gfA.width, h: gfA.height }
    },
    version: prevVer + 1,
    updatedAt: Date.now()
  };

  await setDoc(doc(db,"label_assets", name), payload, { merge:true });
  
  const t = await getDocs(collection(db,"label_templates"));
  const affected:string[]=[];
  t.docs.forEach(d=>{ const r:any=d.data(); if ((r.body||"").includes(`^XG${name}`)) affected.push(`${r.name} v${r.version}`); });

  return NextResponse.json({ ok:true, version: payload.version, meta: {
    gfWidth: gfA.width
  }, affected });
}

export async function GET(req:Request){
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name");
  if (!name) return NextResponse.json({ ok:false, error:"name required" }, { status:400 });

  const s = await getDoc(doc(db,"label_assets", name));
  if (!s.exists()) return NextResponse.json({ ok:false, error:"not-found" }, { status:404 });

  const r:any = s.data();
  return NextResponse.json({ ok:true, ...r });
}
