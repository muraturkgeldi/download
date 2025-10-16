export type Page = { w:number; h:number }; // px
/** mm→px (203dpi Argox için) */
export const mm2px = (mm:number, dpi=203)=> Math.round((mm/25.4)*dpi);
/** A6 dikey yaklaşık: 105×148 mm, A7: 74×105 mm */
export const A6 = { w:mm2px(105), h:mm2px(148) };
export const A7 = { w:mm2px(74),  h:mm2px(105) };

export function autoPickVariant(page:Page){
  const area = page.w*page.h, a6=A6.w*A6.h, a7=A7.w*A7.h;
  // sayfaya en yakın alanlı varyant
  const d6 = Math.abs(area-a6), d7 = Math.abs(area-a7);
  return d6<=d7 ? "A6" : "A7";
}
