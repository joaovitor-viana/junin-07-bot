// Monta e envia os menus com botões (ou texto, se botões estiverem desligados/falharem).
import { sendButtons } from "./buttons.js";
import { PAGE, SECTIONS, SUBMENUS, mainMenu, pageInfo, rpgMenu, subMenu } from "./menus.js";
import { isOwnerNum, isVip, ownerNumber } from "./state.js";

const ROWS_PER_SECTION = 8;
const rowsOf = (items, prefix) => items.map(([c, h]) => ({ title: `${prefix}${c}`, description: (h || "").replace(/[_"*]/g, "").trim() || undefined, id: `${prefix}${c}` }));
const chunk = (rows, n) => Array.from({ length: Math.ceil(rows.length / n) }, (_, i) => rows.slice(i * n, i * n + n));

const MENU_ROWS = [
  ["📥 Downloads", "menubaixar", "play, tiktok, instagram, youtube"], ["🎴 Figurinhas", "menufig", "s, f, attp, ttp, reações"], ["🎨 Logos", "menulogos", "neon, fogo, ouro e mais"],
  ["🎮 Brincadeiras", "menugame", "jogos, rankings, casamento"], ["🌸 Animes", "menuanime", "waifu, personagens"], ["🛡 Administração", "menuadm", "ban, antis, boas-vindas"],
  ["💰 RPG", "menurpg", "gold, minerar, cassino"], ["💎 VIP", "menuvip", "comandos exclusivos"], ["👑 Dono", "menudono", "só o dono"],
];
const EXTRA_ROWS = [
  ["🧉 Members", "menumembros", "perfil, hd, traduzir, falar"], ["🔮 Pesquisas", "menupesquisas", "gemini, clima, wikipedia"], ["🎬 Vídeos", "menuvideos", "efeitos em vídeo"],
  ["🔊 Áudios", "menuaudios", "bass, grave, esquilo"], ["🌷 Informações", "menuinfo", "infobot, listacmd"], ["📜 Menu completo", "menucompleto", "todos os comandos"],
];

export async function sendMainMenu(c) {
  const p = c.prefix;
  const vip = isVip(c.sender) || isOwnerNum(c.sender) || c.isOwner;
  const text = mainMenu({ prefix: p, sender: c.sender, pushname: c.pushname, vip, compact: true });
  const spec = {
    text, mentions: [c.sender], image: true,
    list: { title: "📂 ABRIR MENUS", sections: [
      { title: "Menus principais", rows: MENU_ROWS.map(([t, id, d]) => ({ title: t, description: d, id: p + id })) },
      { title: "Mais menus", rows: EXTRA_ROWS.map(([t, id, d]) => ({ title: t, description: d, id: p + id })) },
      { title: "Atalhos", rows: [["🏓 Ping", "ping"], ["ℹ️ Info do bot", "infobot"], ["👤 Meu perfil", "me"]].map(([t, id]) => ({ title: t, id: p + id })) },
    ] },
    quick: [{ text: "📥 Downloads", id: p + "menubaixar" }, { text: "🎴 Figurinhas", id: p + "menufig" }, { text: "🎮 Brincadeiras", id: p + "menugame" }],
    url: ownerNumber() ? { text: "👑 Falar com o dono", url: `https://wa.me/${ownerNumber()}` } : null,
  };
  if (!(await sendButtons(c, spec))) await c.say(text, [c.sender]);
}

export async function sendSubMenu(c, name, page = 1) {
  const p = c.prefix;
  if (name === "menurpg") {
    const text = rpgMenu({ prefix: p, sender: c.sender });
    const items = SECTIONS.rpg[2];
    const spec = { text, mentions: [c.sender], list: { title: "⚡ EXECUTAR", sections: chunk(rowsOf(items, p), ROWS_PER_SECTION).map((r, i) => ({ title: `Comandos ${i + 1}`, rows: r })) },
      quick: [{ text: "🏠 Menu principal", id: p + "menu" }] };
    if (!(await sendButtons(c, spec))) await c.say(text, [c.sender]);
    return;
  }
  const [key, titulo, emoji] = SUBMENUS[name];
  const { items, page: pg, pages } = pageInfo(key, page);
  const text = subMenu(key, p, titulo, emoji, pg);
  const quick = [];
  if (pg > 1) quick.push({ text: "⬅️ Anterior", id: `${p}${name} ${pg - 1}` });
  quick.push({ text: "🏠 Menu principal", id: p + "menu" });
  if (pg < pages) quick.push({ text: "➡️ Próxima", id: `${p}${name} ${pg + 1}` });
  const spec = {
    text, mentions: [c.sender],
    list: { title: "⚡ EXECUTAR", sections: chunk(rowsOf(items, p), ROWS_PER_SECTION).map((r, i) => ({ title: `${emoji} ${i * ROWS_PER_SECTION + 1 + (pg - 1) * PAGE}–${i * ROWS_PER_SECTION + r.length + (pg - 1) * PAGE}`, rows: r })) },
    quick,
  };
  if (!(await sendButtons(c, spec))) await c.say(text, [c.sender]);
}
