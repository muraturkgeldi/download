type Payload = Record<string,any>;
export const bus = {
  emit(type:string, detail:Payload={}){ 
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(type,{ detail })); 
    }
  },
  on(type:string, fn:(e:CustomEvent)=>void){ 
    if (typeof window !== 'undefined') {
      window.addEventListener(type, fn as any); 
      return ()=> window.removeEventListener(type, fn as any); 
    }
    return () => {};
  },
};
