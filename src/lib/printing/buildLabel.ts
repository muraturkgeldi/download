
export function buildMultiPartLabel(template:string, data:{consignee:string; shipmentId:string; total:number; index:number;}){
  return template
    .replace("${consignee}", data.consignee)
    .replace("${shipmentId}", data.shipmentId)
    .replace("${index}", String(data.index))
    .replace("${total}", String(data.total));
}

    