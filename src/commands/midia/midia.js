import { bundle } from "../../lib/ctx.js";
import { AUDIO_FX, audioFx, toMp3, videoFx } from "../../lib/fx.js";

const MAX_SEC = 300;
async function needMedia(c, kinds, label) {
  const m = c.media(kinds);
  if (!m) { await c.say(`Envie ou marque ${label} com *${c.prefix}${c.command}*.`); return null; }
  if ((m.msg.seconds || 0) > MAX_SEC) { await c.say(`❌ Máximo de ${MAX_SEC / 60} minutos.`); return null; }
  return m;
}
const wrap = (fn) => async (c) => {
  try { await fn(c); } catch (e) { await c.say(`❌ Falha ao processar: ${String(e.message).slice(0, 160)}`); }
};

const defs = {};
for (const name of Object.keys(AUDIO_FX)) {
  defs[name] = wrap(async (c) => {
    const m = await needMedia(c, ["audio", "video"], "um *áudio*"); if (!m) return;
    c.react("⏳");
    await c.send({ audio: await audioFx(await c.download(m), name), mimetype: "audio/mpeg" });
  });
}
defs.tomp3 = wrap(async (c) => {
  const m = await needMedia(c, ["video", "audio"], "um *vídeo*"); if (!m) return;
  c.react("⏳");
  await c.send({ audio: await toMp3(await c.download(m)), mimetype: "audio/mpeg" });
});
for (const [name, kind] of [["videocontrario", "contrario"], ["videolento", "lento"], ["videorapido", "rapido"]]) {
  defs[name] = wrap(async (c) => {
    const m = await needMedia(c, ["video"], "um *vídeo*"); if (!m) return;
    if ((m.msg.seconds || 0) > 60) return c.say("❌ Para esse efeito o vídeo deve ter até 60s.");
    c.react("⏳");
    await c.send({ video: await videoFx(await c.download(m), kind), mimetype: "video/mp4" });
  });
}
export default bundle("midia", defs);
