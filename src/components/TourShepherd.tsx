"use client";
import Shepherd from "shepherd.js";
import "shepherd.js/dist/css/shepherd.css";
import { useEffect } from "react";

export default function TourShepherd(){
  useEffect(()=>{
    const key="tour.v1.done";
    if (localStorage.getItem(key)) return;
    const tour = new Shepherd.Tour({ defaultStepOptions:{ cancelIcon:{enabled:true}, scrollTo:true }});
    tour.addStep({ id:"scan", text:"Buradan barkod/QR tararsın (S).", attachTo:{ element:"#btn-scan", on:"bottom" }, buttons:[{ text:"İleri", action:tour.next }]});
    tour.addStep({ id:"print", text:"Etiketi buradan yazdır (P).", attachTo:{ element:"#btn-print", on:"bottom" }, buttons:[{ text:"Geri", action:tour.back },{ text:"İleri", action:tour.next }]});
    tour.addStep({ id:"preflight", text:"Preflight uyarılarını burada kontrol et.", attachTo:{ element:"#panel-preflight", on:"left" },
      buttons:[{ text:"Bitir", action:()=>{ localStorage.setItem(key,"1"); tour.complete(); }}]});
    
    const currentStepKey = "tour.v1.step";
    const lastStep = localStorage.getItem(currentStepKey);
    
    tour.on('show', () => {
        const currentStepId = tour.currentStep?.id;
        if(currentStepId) {
            localStorage.setItem(currentStepKey, currentStepId);
        }
    });

    if (lastStep) {
        tour.start(lastStep);
    } else {
        tour.start();
    }
  },[]);
  return null;
}
