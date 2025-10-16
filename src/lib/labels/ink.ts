export function estimateInkCoverage(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext("2d")!;
  const { width:w, height:h } = canvas;
  const img = ctx.getImageData(0,0,w,h).data;
  let dark=0, total=w*h;
  for (let i=0;i<img.length;i+=4){
    // luma
    const y = 0.2126*img[i]+0.7152*img[i+1]+0.0722*img[i+2];
    if (y < 160) dark++;
  }
  return Math.round((dark/total)*100);
}
