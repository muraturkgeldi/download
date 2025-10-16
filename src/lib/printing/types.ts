
export type PrinterConn =
 | { type:"ip"; host:string; port:number }
 | { type:"webusb" }
 | { type:"webserial" };
export type Printer = { id:string; name:string; lang:"TSPL"|"ZPL"; pool:string; connection:PrinterConn; profile?:{speed:number;darkness:number;heat?:number} };
