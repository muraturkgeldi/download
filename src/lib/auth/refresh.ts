import { onIdTokenChanged, getAuth } from "firebase/auth";
import { app } from "@/lib/firebase/config";

if (typeof window !== "undefined") {
    onIdTokenChanged(getAuth(app), async (u)=>{
      if (!u) return;
      const t = await u.getIdToken(true); // refresh
      // opsiyonel: token'ı fetch header'larına ekleyen global interceptor'ünüz varsa burada güncelleyiniz
    });
}
