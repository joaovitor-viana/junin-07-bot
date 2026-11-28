import crypto from "node:crypto";
import { ffBuf } from "./ff.js";

/** Insere/atualiza EXIF (pack/autor) em qualquer WebP (estático ou animado). */
export function webpExif(webp, { pack = "", author = "", emojis = ["🤖"] } = {}) {
  try {
    if (webp.toString("ascii", 0, 4) !== "RIFF" || webp.toString("ascii", 8, 12) !== "WEBP") return webp;
    let body = Buffer.from(webp);
    const first = body.toString("ascii", 12, 16);
    if (first !== "VP8X") {
      let w, h;
      if (first === "VP8 ") { w = body.readUInt16LE(26) & 0x3fff; h = body.readUInt16LE(28) & 0x3fff; }
      else if (first === "VP8L") { const b = body.readUInt32LE(21); w = (b & 0x3fff) + 1; h = ((b >> 14) & 0x3fff) + 1; }
      else return webp;
      const vp8x = Buffer.alloc(18);
      vp8x.write("VP8X", 0, "ascii"); vp8x.writeUInt32LE(10, 4);
      vp8x[8] = 0x10; vp8x.writeUIntLE(w - 1, 12, 3); vp8x.writeUIntLE(h - 1, 15, 3);
      body = Buffer.concat([body.subarray(0, 12), vp8x, body.subarray(12)]);
    }
    // remove EXIF antigo, se houver
    let off = 12; const parts = [body.subarray(0, 12)];
    while (off + 8 <= body.length) {
      const id = body.toString("ascii", off, off + 4), size = body.readUInt32LE(off + 4), end = off + 8 + size + (size % 2);
      if (id !== "EXIF") parts.push(body.subarray(off, Math.min(end, body.length)));
      off = end;
    }
    body = Buffer.concat(parts);
    body[20] |= 0x08;
    const json = Buffer.from(JSON.stringify({
      "sticker-pack-id": crypto.randomBytes(16).toString("hex"), "sticker-pack-name": pack, "sticker-pack-publisher": author, emojis,
    }), "utf8");
    const head = Buffer.from([0x49,0x49,0x2a,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00]);
    head.writeUInt32LE(json.length, 14);
    const exif = Buffer.concat([head, json]);
    const ch = Buffer.alloc(8); ch.write("EXIF", 0, "ascii"); ch.writeUInt32LE(exif.length, 4);
    const out = Buffer.concat([body, ch, exif, exif.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
    out.writeUInt32LE(out.length - 8, 4);
    return out;
  } catch { return webp; }
}

const SQUARE = "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=0x00000000,format=rgba";
const COVER = "scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=rgba";
const CIRCLE = `${COVER},geq=lum='p(X,Y)':a='if(lte(hypot(X-256,Y-256),256),255,0)'`;
const MODES = { full: SQUARE, crop: COVER, circle: CIRCLE };

/** Imagem/vídeo/gif → WebP (estático ou animado) já com EXIF. */
export async function toSticker(buf, { kind = "image", mode = "full", pack, author, emojis } = {}) {
  const vf = MODES[mode] || SQUARE;
  if (kind === "image") {
    const webp = await ffBuf(buf, "img", ["-vf", vf, "-frames:v", "1", "-c:v", "libwebp", "-lossless", "0", "-q:v", "65", "-an"], "webp");
    return webpExif(webp, { pack, author, emojis });
  }
  let out;
  for (const [fps, q] of [[15, 50], [12, 38], [9, 28], [7, 20]]) {
    out = await ffBuf(buf, "mp4", ["-t", "8", "-an", "-vf", `fps=${fps},${vf}`, "-c:v", "libwebp", "-lossless", "0", "-q:v", String(q), "-compression_level", "3", "-loop", "0", "-preset", "default"], "webp");
    if (out.length < 950_000) break;
  }
  return webpExif(out, { pack, author, emojis });
}
