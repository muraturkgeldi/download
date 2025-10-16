import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function createRouteDoc({
  title, taskIds, type, ownerUid
}: { title: string; taskIds: string[]; type: "picking"|"putaway"; ownerUid?: string }) {
  const docRef = await addDoc(collection(db,"routes"), {
    title, type, taskIds, ownerUid: ownerUid || null, createdAt: serverTimestamp()
  });
  return docRef.id;
}
