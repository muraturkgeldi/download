import { parseZplOrTspl } from "../parser";

describe("label parser", () => {
  it("^FO + ^FD text yakalar", () => {
    const cmds = parseZplOrTspl("^XA^LH20,20^FO30,40^FDHELLO^FS^XZ");
    expect(cmds.find((c) => c.t === "text" && (c as any).value === "HELLO")).toBeTruthy();
  });
  it("^BQN + ^FDQA QR yakalar", () => {
    const cmds = parseZplOrTspl("^XA^FO20,80^BQN,2,6^FDQA,DATA^FS^XZ");
    expect(cmds.find((c) => c.t === "qr")).toBeTruthy();
  });
  it("^BC barkod + readable", () => {
    const cmds = parseZplOrTspl("^XA^FO20,120^BCN,80,Y,N,N^FD123^FS^XZ");
    const bc = cmds.find((c) => c.t === "barcode") as any;
    expect(bc?.data).toBe("123");
    expect(bc?.readable).toBe(true);
  });
});
