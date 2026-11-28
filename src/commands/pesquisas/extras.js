import { bundle } from "../../lib/ctx.js";
import { ytdlp } from "../../lib/dl.js";

export default bundle("pesqextras", {
  tiktok_stalker: { needsArg: "@usuario", run: async (c) => {
    const u = c.args[0].replace(/^@/, "");
    try {
      const j = JSON.parse(await ytdlp([`https://www.tiktok.com/@${u}`, "-J", "--flat-playlist", "--playlist-end", "3", "-q", "--no-warnings"], { timeout: 60000 }));
      const e = j.entries || [];
      await c.say(`*🎵 TikTok @${u}*\n\n• Nome: ${j.uploader || j.title || u}\n• Perfil: https://www.tiktok.com/@${u}\n\n*Últimos vídeos*\n${e.map((v, i) => `${i + 1}. ${(v.title || "sem título").slice(0, 70)}\n   ${v.url || v.webpage_url || ""}`).join("\n") || "—"}`);
    } catch (err) { await c.say(`❌ Não consegui ver o perfil: ${String(err.message).slice(0, 140)}`); }
  } },
});
