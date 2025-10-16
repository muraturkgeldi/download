import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";

export async function GET(req:Request){
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q")||"").trim().toUpperCase();
  if (!q) return NextResponse.json({ ok:true, hits:[] });
  const cfg = (await getDoc(doc(db,"org_settings","main"))).data() as any || {};
  const prov = cfg.search?.provider || "local";

  // LOCAL: token eşleşmesi (OR)
  if (prov==="local"){
    const toks = q.split(/\s+/).filter(Boolean);
    // Firestore "array-contains-any" 10 limite sahip → ilk 10 token
    const qs = query(collection(db,"search_index"), where("terms","array-contains-any", toks.slice(0,10)));
    const s = await getDocs(qs);
    // skor: kaç token tuttu
    const hits = s.docs.map(d=>{
      const r:any=d.data(); const match = toks.reduce((a,t)=> a + (r.terms.includes(t)?1:0),0);
      return { id:d.id, kind:r.kind, ref:r.ref, name:r.name, score:match };
    }).sort((a,b)=> b.score-a.score).slice(0,50);
    return NextResponse.json({ ok:true, hits });
  }

  // ALGOLIA
  if (prov==="algolia"){
    const { appId, apiKey, index } = cfg.search.algolia||{};
    const r = await fetch(`https://${appId}-dsn.algolia.net/1/indexes/${index}/query`, {
      method:"POST",
      headers:{ "X-Algolia-API-Key": apiKey, "X-Algolia-Application-Id": appId, "Content-Type":"application/json" },
      body: JSON.stringify({ query: q, hitsPerPage: 50 })
    });
    const j:any = await r.json();
    const hits = (j.hits||[]).map((h:any)=> ({ kind:h.kind, ref:h.ref, name:h.name, score:h._rankingInfo?.nbTypos||0 }));
    return NextResponse.json({ ok:true, hits });
  }

  // OPENSEARCH
  if (prov==="opensearch"){
    const { endpoint, index, apiKey } = cfg.search.opensearch||{};
    const r = await fetch(`${endpoint}/${index}/_search`, {
      method:"POST", headers:{ "Content-Type":"application/json", "Authorization":`ApiKey ${apiKey}` },
      body: JSON.stringify({ query:{ multi_match:{ query:q, fields:["name^3","ref","terms"] }}, size:50 })
    });
    const j:any = await r.json();
    const hits = (j.hits?.hits||[]).map((h:any)=> ({ kind:h._source.kind, ref:h._source.ref, name:h._source.name, score:h._score }));
    return NextResponse.json({ ok:true, hits });
  }

  return NextResponse.json({ ok:true, hits:[] });
}
