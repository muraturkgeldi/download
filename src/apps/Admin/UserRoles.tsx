"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useState } from "react";
import { app } from "@/lib/firebase/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { IfPerm } from "@/components/IfPerm";


export default function UserRoles(){
  const { toast } = useToast();
  const [uid,setUid]=useState("");
  const [role,setRole]=useState("user");
  const [busy, setBusy] = useState(false);

  async function save(){
    if(!uid.trim()) {
      toast({ title: "Hata", description: "Kullanıcı ID'si gerekli", variant: "destructive"});
      return;
    }
    setBusy(true);
    try {
      const call = httpsCallable(getFunctions(app), "setUserRole");
      await call({ uid, role });
      toast({ title: "Başarılı", description: "Rol atandı"});
      setUid("");
    } catch(e: any) {
      toast({ title: "Hata", description: e.message, variant: "destructive"});
    } finally {
      setBusy(false);
    }
  }
  
  async function downloadAudit(){
    const r = await fetch("/api/audit/export");
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `audit_${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-4 text-sm space-y-4">
      <IfPerm need="admin:set_role">
        <>
          <div className="font-medium text-base">Kullanıcı Rol Atama</div>
          <div className="space-y-2">
            <Label htmlFor="uid-input">Kullanıcı ID</Label>
            <Input id="uid-input" placeholder="Firebase UID" value={uid} onChange={e=>setUid(e.target.value)}/>
          </div>
          <div className="space-y-2">
            <Label>Rol</Label>
            <Select value={role} onValueChange={setRole}>
                <SelectTrigger>
                    <SelectValue placeholder="Rol seçin" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="supervisor">Supervisor</SelectItem>
                    <SelectItem value="operator">Operator</SelectItem>
                    <SelectItem value="auditor">Auditor</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
            </Select>
          </div>
          <div className="flex gap-4">
            <Button onClick={save} disabled={busy}>{busy ? "Kaydediliyor..." : "Kaydet"}</Button>
          </div>
        </>
      </IfPerm>
       <IfPerm need="audit:export">
         <Button onClick={downloadAudit} variant="outline">Audit Dışa Aktar (HMAC)</Button>
      </IfPerm>
    </div>
  );
}
