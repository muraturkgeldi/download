export async function serialConnect(){ // kullanıcı etkileşimi içinde çağır
  // @ts-ignore
  const port = await navigator.serial.requestPort();
  await port.open({ baudRate: 9600 });
  const writer = port.writable!.getWriter();
  async function send(text:string){ const enc=new TextEncoder(); await writer.write(enc.encode(text)); }
  async function close(){ writer.releaseLock(); await port.close(); }
  return { send, close, port };
}
