export type DSReq = { name:string; kind:"rest"|"sql"; query:string; params?:Record<string,any> };
export type DSRes = any;

export interface DataSource {
  test():Promise<boolean>;
  run(req:DSReq):Promise<DSRes>;
}
