import { createCanvas } from "canvas";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { parseZplOrTspl } from "@/lib/labels/parser";
import QRCode from "qrcode";
import fs from "node:fs";

function draw(cmds: any[], w = 600, h = 300) {
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#000";
  ctx.imageSmoothingEnabled = false;

  const drawText = (
    x: number,
    y: number,
    s: number,
    t: string,
    rot: number = 0
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.font = `${s}px sans-serif`;
    ctx.fillText(t, 0, 0);
    ctx.restore();
  };
  const drawRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    th: number,
    fill?: boolean
  ) => {
    ctx.lineWidth = th;
    if (fill) ctx.fillRect(x, y - h, w, h);
    else ctx.strokeRect(x, y - h, w, h);
  };

  return new Promise<Buffer>(async (res) => {
    for (const cmd of cmds) {
      if (cmd.t === "text")
        drawText(cmd.x, cmd.y + cmd.s, cmd.s, cmd.value, cmd.rot || 0);
      else if (cmd.t === "qr") {
        const tmp = createCanvas(128, 128);
        await QRCode.toCanvas(tmp, cmd.data || "");
        ctx.drawImage(tmp, cmd.x, cmd.y, cmd.size, cmd.size);
      } else if (cmd.t === "rect")
        drawRect(cmd.x, cmd.y, cmd.w, cmd.h, cmd.th, cmd.fill);
      else if (cmd.t === "barcode") {
        drawRect(cmd.x, cmd.y, Math.max(200, cmd.h * 3), cmd.h, 2, false);
      }
    }
    res(c.toBuffer("image/png"));
  });
}

test("ZPL snapshot", async () => {
  const raw = "^XA^LH20,20^FO20,30^FDTEST^FS^FO20,80^BQN,2,6^FDQA,HELLO^FS^XZ";
  const cmds = parseZplOrTspl(raw);
  const png = await draw(cmds);
  const baselinePath = __dirname + "/baselines/zpl_test.png";
  if (!fs.existsSync(baselinePath)) {
    fs.mkdirSync(__dirname + "/baselines", { recursive: true });
    fs.writeFileSync(baselinePath, png);
    console.log("Baseline image created for zpl_test.png");
    return;
  }
  const baseline = fs.readFileSync(baselinePath);
  const img1 = PNG.sync.read(png),
    img2 = PNG.sync.read(baseline);
  const { width, height } = img1;
  const diff = new PNG({ width, height });
  const mismatch = pixelmatch(img1.data, img2.data, diff.data, width, height, {
    threshold: 0.15,
  });
  expect(mismatch).toBeLessThan(1000); // tolerans
});
