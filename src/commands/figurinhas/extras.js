import { bundle } from "../../lib/ctx.js";
import { botName } from "../../lib/menus.js";
import { bget, jget } from "../../lib/net.js";
import { toSticker } from "../../lib/webp.js";

const wrap = (fn) => async (c) => { try { await fn(c); } catch (e) { await c.say(`❌ Falha: ${String(e.message).slice(0, 150)}`); } };
const packOf = (c) => ({ pack: c.user.take?.pack || botName(), author: c.user.take?.author ?? c.pushname });

export default bundle("figextras", {
  figmeme: wrap(async (c) => {
    for (let i = 0; i < 4; i++) {
      const m = await jget("https://meme-api.com/gimme");
      if (m.nsfw || m.spoiler || !/\.(jpe?g|png|webp)$/i.test(m.url)) continue;
      return c.send({ sticker: await toSticker(await bget(m.url), { kind: "image", mode: "full", ...packOf(c) }) });
    }
    await c.say("❌ Não achei um meme agora, tente de novo.");
  }),
  figanime: wrap(async (c) => {
    const j = await jget(`https://api.waifu.pics/sfw/${["waifu", "neko", "shinobu", "megumin"][Math.floor(Math.random() * 4)]}`);
    await c.send({ sticker: await toSticker(await bget(j.url), { kind: "image", mode: "crop", ...packOf(c) }) });
  }),
});
