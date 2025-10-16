export async function usbConnect(){
  // @ts-ignore
  const device = await navigator.usb.requestDevice({ filters: [{ vendorId: 0x0ABC /* Argox vendorId ör */ }] });
  await device.open(); if (device.configuration==null) await device.selectConfiguration(1);
  await device.claimInterface(0);
  async function send(text:string){
    const data=new TextEncoder().encode(text);
    await device.transferOut(1, data); // endpoint id cihaza göre değişir
  }
  async function close(){ await device.releaseInterface(0); await device.close(); }
  return { send, close, device };
}
