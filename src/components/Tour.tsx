"use client";
import { useEffect, useState } from "react";

type Step = { selector: string; title: string; text: string; placement?: "top"|"right"|"bottom"|"left" };

export default function Tour({ id, steps }:{ id:string; steps:Step[] }){
  const [currentIndex, setCurrentIndex] = useState<number>(()=> {
    if (typeof window !== "undefined" && localStorage.getItem("tour_"+id) === "done") {
      return -1;
    }
    return 0;
  });

  useEffect(()=> {
    if (currentIndex === -1) return;

    const step = steps[currentIndex];
    if (!step) return;
    
    const element = document.querySelector(step.selector) as HTMLElement | null;
    element?.scrollIntoView({ behavior: "smooth", block: "center" });

  }, [currentIndex, steps]);

  const handleNext = () => {
    const nextIndex = currentIndex + 1;
    if (nextIndex >= steps.length) {
      handleClose();
    } else {
      setCurrentIndex(nextIndex);
    }
  };
  
  const handleClose = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("tour_"+id, "done");
    }
    setCurrentIndex(-1);
  };

  if (currentIndex < 0 || !steps[currentIndex]) return null;

  const currentStep = steps[currentIndex];
  const element = document.querySelector(currentStep.selector) as HTMLElement | null;
  const rect = element?.getBoundingClientRect();
  const position = rect ? { top: rect.top + window.scrollY, left: rect.left + window.scrollX, height: rect.height } : { top: 100, left: 100, height: 50 };

  return (
    <div className="fixed inset-0 z-[1000]">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div 
        className="absolute bg-card text-card-foreground rounded-xl shadow-2xl p-4 text-sm max-w-xs" 
        style={{ top: position.top + position.height + 8, left: position.left }}
      >
        <div className="font-semibold text-base mb-2">{currentStep.title}</div>
        <div className="opacity-80 mb-4">{currentStep.text}</div>
        <div className="flex gap-2 justify-end">
          <button onClick={handleClose} className="px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-xs">Kapat</button>
          <button onClick={handleNext} className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs">
            {currentIndex === steps.length - 1 ? "Bitir" : "İleri"}
          </button>
        </div>
      </div>
       <div
        className="absolute transition-all duration-300"
        style={{
          top: rect ? rect.top - 4 : 0,
          left: rect ? rect.left - 4 : 0,
          width: rect ? rect.width + 8 : 0,
          height: rect ? rect.height + 8 : 0,
          boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)',
          borderRadius: '8px',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}
