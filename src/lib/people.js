import { bget } from "./net.js";
export async function profilePic(sock, jid) {
  try { const u = await sock.profilePictureUrl(jid, "image"); return u ? await bget(u) : null; } catch { return null; }
}
export async function bioOf(sock, jid) {
  try { const r = await sock.fetchStatus(jid); const s = Array.isArray(r) ? r[0]?.status : r?.status; return s?.status ?? s ?? ""; } catch { return ""; }
}
/** tenta várias URLs até uma funcionar (imagens de busca costumam quebrar). */
export async function firstImage(urls, tries = 6) {
  for (const u of urls.slice(0, tries)) {
    try { const b = await bget(u, { timeout: 15000 }); if (b.length > 2000 && b.length < 8e6) return { buffer: b, url: u }; } catch {}
  }
  return null;
}
