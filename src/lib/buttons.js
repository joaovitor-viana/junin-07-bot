// Mensagens com botões. Modos (G.buttonMode): native | hl (padrão) | legacy | off
// Se o modo escolhido falhar, quem chama usa o texto simples (retorno false).
import { generateWAMessageFromContent, prepareWAMessageMedia, proto } from "../baileys.js";
import { createLogger } from "../utils/logger.js";
import { renderLogo } from "./fx.js";
import { botName } from "./menus.js";
import { G } from "./state.js";

const log = createLogger("buttons");
export const MODES = ["native", "hl", "legacy", "off"];
export const getMode = () => (MODES.includes(G.buttonMode) ? G.buttonMode : (process.env.BUTTON_MODE || "hl"));
const cut = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + "…" : String(s));

// ---------- imagem de cabeçalho (logo gerada, em cache) ----------
let hdr = null;
async function header(sock) {
  if (G.buttonHeader === false) return null;
  const key = botName();
  if (hdr && hdr.key === key && Date.now() - hdr.at < 6 * 3600e3) return hdr.media;
  try {
    const png = await renderLogo(key.replace(/[^\p{L}\p{N} _.\-]/gu, "").trim().slice(0, 24) || "BOT", "neon");
    const media = await prepareWAMessageMedia({ image: png }, { upload: sock.waUploadToServer });
    hdr = { key, at: Date.now(), media };
    return media;
  } catch (e) { log.warn("sem imagem de cabeçalho:", e.message); G.buttonHeader = false; return null; }
}

function flowButtons({ list, quick = [], url }) {
  const b = [];
  if (list) {
    b.push({ name: "single_select", buttonParamsJson: JSON.stringify({
      title: cut(list.title, 24),
      sections: list.sections.map((s) => ({ title: cut(s.title, 24), highlight_label: "", rows: s.rows.map((r) => ({ header: "", title: cut(r.title, 24), description: cut(r.description || "", 72), id: r.id })) })),
    }) });
  }
  for (const q of quick.slice(0, 3)) b.push({ name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: cut(q.text, 20), id: q.id }) });
  if (url) b.push({ name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: cut(url.text, 20), url: url.url, merchant_url: url.url }) });
  return b;
}

/** spec: { text, footer, mentions, list:{title,sections:[{title,rows:[{title,description,id}]}]}, quick:[{text,id}], url:{text,url}, image:true } */
export async function sendButtons(c, spec, mode = getMode()) {
  const { sock, from, info } = c;
  if (mode === "off") return false;
  try {
    const footer = spec.footer || botName();
    if (mode === "native") {
      const media = spec.image ? await header(sock) : null;
      const msg = generateWAMessageFromContent(from, {
        viewOnceMessage: { message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          interactiveMessage: proto.Message.InteractiveMessage.create({
            body: { text: spec.text }, footer: { text: footer },
            header: { title: "", subtitle: "", hasMediaAttachment: !!media, ...(media || {}) },
            nativeFlowMessage: { buttons: flowButtons(spec), messageParamsJson: "" },
            contextInfo: { mentionedJid: spec.mentions || [] },
          }),
        } },
      }, { quoted: info, userJid: sock.user?.id });
      const nodes = [{ tag: "biz", attrs: {}, content: [{ tag: "interactive", attrs: { type: "native_flow", v: "1" }, content: [{ tag: "native_flow", attrs: { v: "9", name: "mixed" } }] }] }];
      if (!from.endsWith("@g.us")) nodes.push({ tag: "bot", attrs: { biz_bot: "1" } });
      await sock.relayMessage(from, msg.message, { messageId: msg.key.id, additionalNodes: nodes });
      return true;
    }
    if (mode === "hl") {
      await sock.sendMessage(from, { text: spec.text, footer, mentions: spec.mentions || [], interactiveButtons: flowButtons(spec) }, { quoted: info });
      return true;
    }
    if (mode === "legacy") {
      if (spec.list) {
        await sock.sendMessage(from, { text: spec.text, footer, title: "", buttonText: cut(spec.list.title, 24), mentions: spec.mentions || [],
          sections: spec.list.sections.map((s) => ({ title: s.title, rows: s.rows.map((r) => ({ title: r.title, description: r.description || "", rowId: r.id })) })) }, { quoted: info });
      } else {
        await sock.sendMessage(from, { text: spec.text, footer, mentions: spec.mentions || [], headerType: 1,
          buttons: (spec.quick || []).slice(0, 3).map((q) => ({ buttonId: q.id, buttonText: { displayText: q.text }, type: 1 })) }, { quoted: info });
      }
      return true;
    }
  } catch (e) { log.warn(`botões (${mode}) falharam: ${e.message}`); }
  return false;
}

/** Descobre o comando clicado (id do botão/lista) em qualquer um dos formatos. */
export function buttonIdOf(content) {
  const p = content?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (p) { try { const id = JSON.parse(p).id; if (id) return String(id); } catch {} }
  return content?.buttonsResponseMessage?.selectedButtonId || content?.listResponseMessage?.singleSelectReply?.selectedRowId || content?.templateButtonReplyMessage?.selectedId || null;
}
