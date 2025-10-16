import { redirect } from "next/navigation";
export default function QRWO({ params }:{ params:{ id:string } }){
  return redirect(`/m/wo/fast/${params.id}`);
}
