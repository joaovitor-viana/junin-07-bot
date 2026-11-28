// Efeitos de áudio/vídeo, figurinhas de texto, logos e efeitos de imagem — tudo local via ffmpeg.
import { esc, ffBuf, ffGen, findFont, withTextFile, wrap } from "./ff.js";
import { webpExif } from "./webp.js";

// ---------- áudio ----------
const R = (f) => `aresample=44100,asetrate=44100*${f},aresample=44100`;
export const AUDIO_FX = {
  grave: `${R(0.78)}`, grave2: `${R(0.62)}`, esquilo: `${R(1.6)}`,
  estourar: "acrusher=bits=6:mode=log:aa=1:mix=0.9,volume=6dB,alimiter=limit=0.9",
  estourar2: "acrusher=bits=4:mode=log:aa=1:mix=1,volume=12dB,alimiter=limit=0.9",
  bass: "bass=g=18", bass2: "bass=g=28,equalizer=f=60:t=q:w=1:g=8", bass3: "bass=g=40,equalizer=f=50:t=q:w=1:g=12,volume=-6dB",
  vozmenino: `${R(1.3)},atempo=0.77`, reverse: "areverse", fat: `${R(0.85)},atempo=1.15`,
  alto: "volume=14dB,alimiter=limit=0.95", deep: `${R(0.88)},bass=g=10`, deep1: `${R(0.8)},bass=g=16`,
  speedup: `${R(1.25)}`, audiolento: "atempo=0.7",
};
export const audioFx = (buf, name) => ffBuf(buf, "bin", ["-vn", "-af", AUDIO_FX[name], "-c:a", "libmp3lame", "-q:a", "3"], "mp3");
export const toMp3 = (buf) => ffBuf(buf, "bin", ["-vn", "-c:a", "libmp3lame", "-q:a", "3"], "mp3");
export const toPtt = (buf) => ffBuf(buf, "bin", ["-vn", "-c:a", "libopus", "-b:a", "32k", "-ar", "48000", "-ac", "1"], "ogg");
export const videoFx = (buf, kind) => {
  const vf = { contrario: ["-vf", "reverse", "-af", "areverse"], lento: ["-vf", "setpts=2*PTS", "-af", "atempo=0.5"], rapido: ["-vf", "setpts=0.5*PTS", "-af", "atempo=2"] }[kind];
  return ffBuf(buf, "mp4", [...vf, "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart"], "mp4");
};

// ---------- figurinhas de texto (ttp / attp) ----------
const PALETTES = [["0xff3b30", "0xff9500", "0xffcc00", "0x34c759", "0x00c7be", "0x007aff", "0xaf52de"]];
function fit(text) {
  const t = String(text).slice(0, 120);
  const w = t.length <= 6 ? 8 : t.length <= 14 ? 11 : t.length <= 30 ? 15 : 20;
  const lines = wrap(t, w);
  const n = lines.split("\n").length;
  const size = Math.max(34, Math.min(130, Math.floor(480 / Math.max(n, 1) / 1.35), Math.floor(980 / Math.max(w, 1) / 1.0)));
  return { lines, size: Math.min(size, Math.floor(500 / (w * 0.62))) };
}
export async function textSticker(text, { animated = false, color = "white", border = "black", variant = 0, pack, author } = {}) {
  const font = esc(findFont()), { lines, size } = fit(text);
  return withTextFile(lines, async (tf) => {
    const dt = (fc, extra = "") => `drawtext=fontfile='${font}':textfile='${esc(tf)}':fontsize=${size}:fontcolor=${fc}:borderw=${variant % 2 ? 0 : Math.max(3, size / 14 | 0)}:bordercolor=${border}:line_spacing=6:x=(w-text_w)/2:y=(h-text_h)/2${extra}`;
    if (!animated) {
      const webp = await ffGen(["-f", "lavfi", "-i", "color=c=black@0.0:s=512x512:d=1,format=rgba", "-vf", dt(color), "-frames:v", "1", "-c:v", "libwebp", "-lossless", "0", "-q:v", "75"], "webp");
      return webpExif(webp, { pack, author, emojis: ["💬"] });
    }
    const pal = PALETTES[0], step = 0.2;
    const chain = pal.map((c, i) => dt(c, `:enable='between(t,${(i * step).toFixed(2)},${((i + 1) * step).toFixed(2)})'`)).join(",");
    const webp = await ffGen(["-f", "lavfi", "-i", `color=c=black@0.0:s=512x512:d=${(pal.length * step).toFixed(2)}:r=15,format=rgba`, "-vf", chain, "-c:v", "libwebp", "-lossless", "0", "-q:v", "50", "-loop", "0"], "webp");
    return webpExif(webp, { pack, author, emojis: ["✨"] });
  });
}
export async function quoteCard(text, name, { pack, author } = {}) {
  const font = esc(findFont()), { lines, size } = fit(text);
  return withTextFile(lines, (tf) => withTextFile(`— ${String(name).slice(0, 24)}`, async (nf) => {
    const vf = `drawbox=x=0:y=0:w=iw:h=ih:color=0x1f2430@1:t=fill,drawtext=fontfile='${font}':textfile='${esc(tf)}':fontsize=${Math.min(size, 70)}:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2-20,drawtext=fontfile='${font}':textfile='${esc(nf)}':fontsize=30:fontcolor=0xa0a8b8:x=(w-text_w)/2:y=h-90`;
    const webp = await ffGen(["-f", "lavfi", "-i", "color=c=0x1f2430:s=512x512:d=1,format=rgba", "-vf", vf, "-frames:v", "1", "-c:v", "libwebp", "-lossless", "0", "-q:v", "75"], "webp");
    return webpExif(webp, { pack, author, emojis: ["💬"] });
  }));
}

// ---------- logos (estilos próprios, sem site externo) ----------
// fill: gradiente vertical [topo, base]; bg: fundo [topo, base]; glow: brilho (cor do brilho = fill); border: contorno
export const LOGO_STYLES = {
  neon: { bg: ["0x090912", "0x0d0d22"], fill: ["0xffffff", "0x7df9ff"], glow: 22, gc: "0x00e5ff" },
  neonpink: { bg: ["0x120914", "0x1c0b22"], fill: ["0xffffff", "0xff7be5"], glow: 22, gc: "0xff2bd6" },
  neongreen: { bg: ["0x07110a", "0x0a1a10"], fill: ["0xffffff", "0x9bff9b"], glow: 22, gc: "0x22ff44" },
  neonred: { bg: ["0x140808", "0x200a0a"], fill: ["0xffffff", "0xff9b9b"], glow: 22, gc: "0xff2222" },
  gold: { bg: ["0x1a1306", "0x050402"], fill: ["0xfff3b0", "0xb8860b"], glow: 6, gc: "0xffd700", border: "0x5a3d00" },
  silver: { bg: ["0x14161a", "0x050506"], fill: ["0xffffff", "0x8a929c"], glow: 5, gc: "0xcfd8e3", border: "0x30343a" },
  fire: { bg: ["0x1a0500", "0x000000"], fill: ["0xffee55", "0xff2a00"], glow: 18, gc: "0xff5500" },
  ice: { bg: ["0x061a2b", "0x020912"], fill: ["0xffffff", "0x6ec6ff"], glow: 14, gc: "0x9fe3ff" },
  blood: { bg: ["0x120000", "0x000000"], fill: ["0xff3030", "0x7a0000"], glow: 10, gc: "0xaa0000", border: "0x200000" },
  toxic: { bg: ["0x061200", "0x010400"], fill: ["0xe6ff3b", "0x2bb400"], glow: 16, gc: "0x7dff00" },
  rainbow: { bg: ["0x101018", "0x050508"], fill: ["0xff4d4d", "0x4d6bff"], glow: 12, gc: "0xffffff" },
  purple: { bg: ["0x120a1f", "0x05020a"], fill: ["0xf0c8ff", "0x8a2be2"], glow: 16, gc: "0xb44cff" },
  wood: { bg: ["0x3b2412", "0x1d1108"], fill: ["0xf2cf9a", "0xa8693a"], glow: 0, gc: "0x000000", border: "0x2a1608" },
  paper: { bg: ["0xf4ecd8", "0xe2d4b0"], fill: ["0x3a2f20", "0x1c150b"], glow: 0, gc: "0x000000", light: true },
  matrix: { bg: ["0x000a00", "0x000000"], fill: ["0xb6ffb6", "0x00ff41"], glow: 12, gc: "0x00ff41" },
  lava: { bg: ["0x1c0600", "0x000000"], fill: ["0xffd23f", "0xd62800"], glow: 14, gc: "0xff4500", border: "0x3a0800" },
  dark: { bg: ["0x1a1a1f", "0x000000"], fill: ["0xf2f2f2", "0x9a9aa5"], glow: 4, gc: "0xffffff", border: "0x000000" },
  pink: { bg: ["0xffe3f1", "0xffb8da"], fill: ["0xff5fb2", "0xc2005f"], glow: 0, gc: "0xffffff", light: true },
  game: { bg: ["0x1b1030", "0x0a0618"], fill: ["0xffffff", "0xffcf33"], glow: 10, gc: "0xff7a00", border: "0x240a40" },
};
export async function renderLogo(text, styleName) {
  const s = LOGO_STYLES[styleName] || LOGO_STYLES.neon;
  const W = 1000, H = 500, font = esc(findFont());
  const { lines, size } = fit(text);
  const fs = Math.min(size * 1.8, 230) | 0;
  return withTextFile(lines, async (tf) => {
    const dt = (extra) => `drawtext=fontfile='${font}':textfile='${esc(tf)}':fontsize=${fs}:line_spacing=8:x=(w-text_w)/2:y=(h-text_h)/2${extra}`;
    const grad = (a, b) => `gradients=s=${W}x${H}:c0=${a}:c1=${b}:x0=0:y0=0:x1=0:y1=${H}:nb_colors=2:d=1:r=1`;
    const parts = [
      `${grad(s.bg[0], s.bg[1])},format=rgba[bg]`,
      `color=c=black:s=${W}x${H}:d=1,format=rgba,${dt(":fontcolor=white")}[mask]`,
      `${grad(s.fill[0], s.fill[1])},format=rgba[gr]`,
      "[gr][mask]blend=all_mode=multiply[fill]",
    ];
    let base = "[bg]", top = "[fill]";
    if (s.light) {
      parts[1] = parts[1].replace("[mask]", "[m0]");
      parts.splice(2, 0, "[m0]split=2[mask][m1]", "[m1]negate[inv]");
      parts.push("[bg][inv]blend=all_mode=multiply[bk]", "[bk][fill]blend=all_mode=screen,format=rgb24[out]");
      return ffGen(["-filter_complex", parts.join(";"), "-map", "[out]", "-frames:v", "1"], "png");
    }
    if (s.border) {
      parts.push(`color=c=black:s=${W}x${H}:d=1,format=rgba,${dt(`:fontcolor=${s.border}:borderw=${Math.max(5, fs / 12 | 0)}:bordercolor=${s.border}`)}[bd]`);
      parts.push(`${base}[bd]blend=all_mode=lighten[b1]`); base = "[b1]";
    }
    if (s.glow) {
      parts.push("[fill]split=2[fa][fb]", `[fa]gblur=sigma=${s.glow}[gl]`, `${base}[gl]blend=all_mode=screen[b2]`); base = "[b2]"; top = "[fb]";
    }
    parts.push(`${base}${top}blend=all_mode=screen,format=rgb24[out]`);
    return ffGen(["-filter_complex", parts.join(";"), "-map", "[out]", "-frames:v", "1"], "png");
  });
}

// ---------- efeitos em imagem (foto de perfil / imagem marcada) ----------
export const IMG_FX = {
  borrar: "boxblur=luma_radius=18:luma_power=2",
  lgbt: "split[a][b];[b]drawbox=x=0:y=0:w=iw:h=ih/6:color=red@0.45:t=fill,drawbox=x=0:y=ih/6:w=iw:h=ih/6:color=orange@0.45:t=fill,drawbox=x=0:y=ih*2/6:w=iw:h=ih/6:color=yellow@0.45:t=fill,drawbox=x=0:y=ih*3/6:w=iw:h=ih/6:color=green@0.45:t=fill,drawbox=x=0:y=ih*4/6:w=iw:h=ih/6:color=blue@0.45:t=fill,drawbox=x=0:y=ih*5/6:w=iw:h=ih/6:color=purple@0.45:t=fill[c];[a][c]overlay",
  morto: "hue=s=0,eq=brightness=-0.15:contrast=1.2,drawbox=x=0:y=0:w=iw:h=ih:color=black@0.25:t=fill",
  preso: "eq=saturation=0.6,drawbox=x=iw*0.12:y=0:w=iw*0.04:h=ih:color=black@0.85:t=fill,drawbox=x=iw*0.30:y=0:w=iw*0.04:h=ih:color=black@0.85:t=fill,drawbox=x=iw*0.48:y=0:w=iw*0.04:h=ih:color=black@0.85:t=fill,drawbox=x=iw*0.66:y=0:w=iw*0.04:h=ih:color=black@0.85:t=fill,drawbox=x=iw*0.84:y=0:w=iw*0.04:h=ih:color=black@0.85:t=fill",
  procurado: "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,drawbox=x=0:y=0:w=iw:h=ih:color=0x5a3b1a:t=iw/30",
  deletem: "boxblur=6:1,eq=saturation=0.5,drawbox=x=0:y=ih*0.42:w=iw:h=ih*0.16:color=red@0.8:t=fill",
  lixo: "eq=saturation=0.4:brightness=-0.1,drawbox=x=0:y=ih*0.42:w=iw:h=ih*0.16:color=0x444444@0.85:t=fill",
  merda: "colorchannelmixer=.6:.4:0:0:.4:.35:0:0:.1:.1:.1,drawbox=x=0:y=ih*0.42:w=iw:h=ih*0.16:color=0x4a2f12@0.85:t=fill",
};
export const IMG_FX_LABEL = { procurado: "PROCURADO", morto: "R.I.P", deletem: "DELETADO", lixo: "LIXO", merda: "MERDA", preso: "PRESO" };
export async function imageFx(buf, name) {
  const font = esc(findFont());
  const label = IMG_FX_LABEL[name];
  return withTextFile(label || " ", async (tf) => {
    const base = `scale=640:640:force_original_aspect_ratio=increase,crop=640:640,${IMG_FX[name]}`;
    const txt = label ? `,drawtext=fontfile='${font}':textfile='${esc(tf)}':fontsize=${name === "procurado" ? 90 : 70}:fontcolor=white:borderw=4:bordercolor=black:x=(w-text_w)/2:y=${name === "procurado" ? "h*0.06" : name === "morto" ? "h*0.8" : "(h-text_h)/2"}` : "";
    const vf = base.includes("[a]") ? `${base}${txt ? `,${txt.slice(1)}` : ""}` : `${base}${txt}`;
    return ffBuf(buf, "img", ["-vf", vf, "-frames:v", "1"], "png");
  });
}
export const hdImage = (buf) => ffBuf(buf, "img", ["-vf", "scale=iw*2:ih*2:flags=lanczos,unsharp=5:5:1.0:5:5:0.0", "-frames:v", "1", "-q:v", "2"], "jpg");
