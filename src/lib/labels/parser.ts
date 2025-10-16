export type CmdText = {
  t: "text";
  x: number;
  y: number;
  s: number;
  value: string;
  rot?: 0 | 90 | 180 | 270;
  invert?: boolean;
  fontFamily?: string;
  dir?: "ltr" | "rtl";
};
export type CmdQr = { t: "qr"; x: number; y: number; size: number; data: string };
export type CmdBarcode = {
  t: "barcode";
  x: number;
  y: number;
  w: number;
  h: number;
  fmt: "code128" | "code39" | "itf";
  data: string;
  readable?: boolean;
};
export type CmdRect = {
  t: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  th: number;
  fill?: boolean;
  r?: number;
  invert?: boolean;
  style?: "SOLID" | "DASH";
};
export type CmdFontChange = {
  t: "font_change";
  family?: string;
  h?: number;
  w?: number;
};
export type CmdFieldBlock = {
  t: "field_block";
  width: number;
  lines: number;
  spacing: number;
  align: "L" | "C" | "R";
};
export type CmdImg = { t: "img"; name: string; w: number; h: number; x:number; y:number; };


export type Cmd = CmdText | CmdQr | CmdBarcode | CmdRect | CmdFontChange | CmdFieldBlock | CmdImg;

export function parseZplOrTspl(raw: string): Cmd[] {
  const out: Cmd[] = [];
  // ZPL state
  let LHx = 0,
    LHy = 0;
  let curFO = { x: 0, y: 0 };
  let FT: { x: number; y: number } | null = null;
  let BY = { w: 2, r: 3, h: 80 };
  let FW: "N" | "R" | "I" | "B" = "N"; // global orientation

  let FIELD = { fr: false, a_orient: null as null | "N" | "R" | "I" | "B" };

  const lines = raw.split(/\r?\n/).map((s) => s.trim());
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];

    if (/^\^FO/.test(ln)) {
      FIELD = { fr: false, a_orient: null };
      const m = ln.match(/\^FO(\-?\d+),(\-?\d+)/);
      if (m) curFO = { x: +m[1], y: +m[2] };
    }
    if (/^\^FT/.test(ln)) {
      FIELD = { fr: false, a_orient: null };
      const m = ln.match(/\^FT(\-?\d+),(\-?\d+)/);
      if (m) { FT = { x: +m[1], y: +m[2] }; curFO = { x: +m[1], y: +m[2] }; }
    }
    if (/^\^FR/.test(ln)) {
      FIELD.fr = true;
      continue;
    }

    if (/^\^XG/.test(ln)){
        const m = ln.match(/\^XG([^,]+),(\d+),(\d+)/);
        if (m) out.push({ t:"img", name:m[1], w:+m[2], h:+m[3], x:curFO.x, y:curFO.y });
        continue;
    }


    if (/^\^LH/.test(ln)) {
      const m = ln.match(/\^LH(\-?\d+),(\-?\d+)/);
      if (m) {
        LHx = +m[1];
        LHy = +m[2];
      }
      continue;
    }
    if (/^\^FW/.test(ln)) {
      const m = ln.match(/\^FW([NRIB])/);
      if (m) {
        FW = m[1] as any;
      }
      continue;
    }
    if (/^\^CF/.test(ln)) {
      const m = ln.match(/\^CF([0A-Z])?,?(\d+)?,?(\d+)?/);
      if (m) {
        out.push({
          t: "font_change",
          family: m[1],
          h: m[2] ? +m[2] : undefined,
          w: m[3] ? +m[3] : undefined,
        });
      }
      continue;
    }
    if (/^\^A@/.test(ln)) {
      const m = ln.match(/^\^A@,?(\d+)?,?(\d+)?,?([^,\s\^]+)?/);
      if (m) {
        out.push({
          t: "font_change",
          h: m[1] ? +m[1] : undefined,
          w: m[2] ? +m[2] : undefined,
          family: m[3] || undefined,
        });
      }
      continue;
    }
    if (/^\^A[A-Z][NRIB]?,/.test(ln)) {
      const m = ln.match(/^\^A([A-Z])([NRIB])?,(\d+)?,?(\d+)?/); // f,o,h,w
      if (m) {
        FIELD.a_orient = (m[2] as any) || null;
        out.push({
          t: "font_change",
          family: m[1],
          h: m[3] ? +m[3] : undefined,
          w: m[4] ? +m[4] : undefined,
        });
      }
      continue;
    }
    if (/^\^FB/.test(ln)) {
      const m = ln.match(/\^FB(\d+),(\d+),(\-?\d+),([LCR])/);
      if (m) {
        out.push({
          t: "field_block",
          width: +m[1],
          lines: +m[2],
          spacing: +m[3],
          align: m[4] as any,
        });
      }
      continue;
    }
    if (/^\^BY/.test(ln)) {
      const m = ln.match(/\^BY(\d+)?(?:,(\d+))?(?:,(\d+))?/);
      if (m) {
        BY.w = m[1] ? +m[1] : BY.w;
        BY.r = m[2] ? +m[2] : BY.r;
        BY.h = m[3] ? +m[3] : BY.h;
      }
      continue;
    }
    if (/\^FD.+\^FS/.test(ln)) {
      const d = ln.match(/\^FD(.+?)\^FS/)!;
      let fx = LHx,
        fy = LHy;
      const f = ln.match(/\^FO(\-?\d+),(\-?\d+)/);
      if (FT) {
        fx = (FT.x || 0) + LHx;
        fy = (FT.y || 0) + LHy;
      } else if (f) {
        fx = +f[1] + LHx;
        fy = +f[2] + LHy;
      }

      const rotKey = FIELD.a_orient ?? FW;
      const angle =
        (rotKey === "N" ? 0 : rotKey === "R" ? 90 : rotKey === "I" ? 180 : 270) as
          | 0
          | 90
          | 180
          | 270;
      const hasRTL = /[\u0590-\u08FF]/.test(d[1]);
      out.push({
        t: "text",
        x: fx,
        y: fy,
        s: 16,
        value: d[1],
        rot: angle,
        invert: FIELD.fr,
        dir: hasRTL ? "rtl" : "ltr",
      });
      FT = null;
      FIELD.a_orient = null;
      continue;
    }

    if (/^\^FO\d+,\d+\^GB/.test(ln)) {
      const p1 = ln.match(/\^FO(-?\d+),(-?\d+)/)!;
      const p2 = ln.match(/\^GB(\d+),(\d+),(\d+)(?:,([BW]))?(?:,(\d+))?/)!;
      const color = (p2[4] || "B").toUpperCase();
      const invert = color === "W" || FIELD.fr;
      out.push({
        t: "rect",
        x: +p1[1] + LHx,
        y: +p1[2] + LHy,
        w: +p2[1],
        h: +p2[2],
        th: +p2[3],
        fill: false,
        r: p2[5] ? +p2[5] : 0,
        invert,
      });
      continue;
    }

     if (/^\^GW(-?\d+),(-?\d+),(\d+),(\d+),(\d+),(SOLID|DASH)/.test(ln)) {
        const m = ln.match(/\^GW(-?\d+),(-?\d+),(\d+),(\d+),(\d+),(SOLID|DASH)/)!;
        out.push({ t: "rect", x: +m[1], y: +m[2], w: +m[3], h: +m[4], th: +m[5], fill:false, style:m[6] as any });
        continue;
    }


    if (/^\^FO\d+,\d+\^BQN/.test(ln)) {
      const m1 = ln.match(/\^FO(\-?\d+),(\-?\d+)/)!;
      let payload = "";
      for (let j = i; j < Math.min(i + 4, lines.length); j++) {
        const fd = lines[j].match(/\^FDQA,(.+?)\^FS/);
        if (fd) {
          payload = fd[1];
          break;
        }
      }
      out.push({
        t: "qr",
        x: +m1[1] + LHx,
        y: +m1[2] + LHy,
        size: 120,
        data: payload,
      });
      continue;
    }

    if (/^\^FO\d+,\d+\^B(C|3|2)/.test(ln)) {
      const m1 = ln.match(/\^FO(\-?\d+),(\-?\d+)/)!;
      const bc = ln.match(/\^BC[NRIB]?,?(\d+)?,?([YN])?/);
      const h = bc?.[1] ? +bc[1] : BY.h;
      const readable = bc?.[2] ? bc[2].toUpperCase() === "Y" : false;
      const fmt = ln.includes("^BC")
        ? "code128"
        : ln.includes("^B3")
          ? "code39"
          : "itf";
      let text = "";
      for (let j = i; j < Math.min(i + 4, lines.length); j++) {
        const fd = lines[j].match(/\^FD(.+?)\^FS/);
        if (fd) {
          text = fd[1];
          break;
        }
      }
      out.push({
        t: "barcode",
        x: +m1[1] + LHx,
        y: +m1[2] + LHy,
        h,
        w: BY.w,
        data: text,
        fmt,
        readable,
      });
      continue;
    }

    if (/^BAR\s+/i.test(ln)) {
      const m = ln.match(/^BAR\s+(\d+),(\d+),(\d+),(\d+)/i);
      if (m) {
        out.push({
          t: "rect",
          x: +m[1],
          y: +m[2],
          w: +m[3],
          h: +m[4],
          th: 1,
          fill: true,
        });
      }
      continue;
    }
    if (/^BOX\s+/i.test(ln)) {
      const m = ln.match(/^BOX\s+(\d+),(\d+),(\d+),(\d+),(\d+)/i);
      if (m) {
        out.push({
          t: "rect",
          x: +m[1],
          y: +m[2],
          w: +m[3] - +m[1],
          h: +m[4] - +m[2],
          th: +m[5],
          fill: false,
        });
      }
      continue;
    }
    if (/^LINE\s+/i.test(ln)) {
      const m = ln.match(/^LINE\s+(\d+),(\d+),(\d+),(\d+),(\d+)/i);
      if (m) {
        const x1 = +m[1],
          y1 = +m[2],
          x2 = +m[3],
          y2 = +m[4],
          th = +m[5];
        out.push({
          t: "rect",
          x: Math.min(x1, x2),
          y: Math.min(y1, y2),
          w: Math.max(1, Math.abs(x2 - x1) || th),
          h: Math.max(1, Math.abs(y2 - y1) || th),
          th,
          fill: true,
        });
      }
      continue;
    }
    if (/^TEXT\s+/i.test(ln)) {
      const m = ln.match(
        /^TEXT\s+(\d+),(\d+),".*?",(\d+),(\d+),(\d+),"(.+)"$/i
      );
      if (m) {
        const x = +m[1],
          y = +m[2],
          rot = Number(m[3]) as 0 | 90 | 180 | 270,
          sx = +m[4],
          sy = +m[5],
          t = m[6];
        const hasRTL = /[\u0590-\u08FF]/.test(t);
        out.push({
          t: "text",
          x,
          y,
          s: 14 * Math.max(sx, sy),
          value: t,
          rot,
          dir: hasRTL ? "rtl" : "ltr",
        });
      }
      continue;
    }
    if (/^QRCODE\s+/i.test(ln)) {
      const m = ln.match(/^QRCODE\s+(\d+),(\d+),.*,"(.+)"$/i);
      if (m) {
        out.push({ t: "qr", x: +m[1], y: +m[2], size: 120, data: m[3] });
      }
      continue;
    }
    if (/^BARCODE\s+/i.test(ln)) {
      const m = ln.match(
        /^BARCODE\s+(\-?\d+),(\-?\d+),"(.*?)",(\d+),(\d+),(\d+),(\d+),(\d+),"(.+)"$/i
      );
      if (m) {
        const x = +m[1],
          y = +m[2],
          type = m[3].toLowerCase(),
          h = +m[4],
          readable = +m[5] === 1,
          narrow = +m[7],
          data = m[9];
        let fmt: "code128" | "code39" | "itf" = "code128";
        if (type.includes("39")) fmt = "code39";
        else if (type.includes("128")) fmt = "code128";
        else if (type.includes("itf") || type.includes("i2of5")) fmt = "itf";
        out.push({ t: "barcode", x, y, h, w: narrow, data, fmt, readable });
      }
      continue;
    }
  }
  return out;
}
